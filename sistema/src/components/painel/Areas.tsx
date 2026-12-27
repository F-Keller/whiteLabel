'use client'
import Link from 'next/link'
import { useState } from 'react'
import { excluirArea, salvarArea } from '@/app/painel/[slug]/acoes'
import { Folha } from '@/components/ui/Folha'
import { Icone } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import { acharArea } from '@/lib/entrega'
import { digitos, mostrarCep } from '@/lib/texto'
import type { Area } from '@/lib/tipos'
import { Aviso, Bloco, Campo, Confirmar, Dinheiro, Interruptor, Pagina, useAcao } from './campos'
import { useCentral } from './Central'

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
const TIPOS = [['cidade', 'Cidade inteira', 'Um valor só para a cidade'], ['bairro', 'Bairros', 'Valor por grupo de bairros'], ['cep', 'Faixa de CEP', 'Do CEP inicial ao final'], ['uf', 'Estados', 'Envio para outras cidades']] as const
type Form = Omit<Area, 'id'> & { id: string | null; textoBairros: string }
const nova = (cidade: string): Form => ({ id: null, nome: '', tipo: 'bairro', cidade, bairros: [], textoBairros: '', ufs: [], cepIni: '', cepFim: '', taxa: null, prazo: '', minimo: 0, envio: false, ativa: true })
const alcance = (a: Area) => ({ bairro: `${a.bairros.join(', ')} (${a.cidade})`, cidade: `Toda a cidade de ${a.cidade}`, cep: `CEP ${mostrarCep(a.cepIni)} a ${mostrarCep(a.cepFim)}`, uf: a.ufs.join(', ') })[a.tipo]

export function Areas({ areas, cidade, ligada }: { areas: Area[]; cidade: string; ligada: boolean }) {
  const { loja } = useCentral()
  const [f, setF] = useState<Form | null>(null)
  const { indo, recado, executar } = useAcao()
  const m = (x: Partial<Form>) => setF((a) => a && { ...a, ...x })
  const [combinar, setCombinar] = useState(false)
  const abrir = (a: Area | null) => { setF(a ? { ...a, textoBairros: a.bairros.join('\n') } : nova(cidade)); setCombinar(!!a && a.taxa == null) }
  return (
    <Pagina titulo="Entrega" descricao="Quando mais de uma área serve para o endereço, vale a mais específica: bairro, faixa de CEP, cidade e, por último, estado." acoes={!loja.leitura && <button type="button" className="botao-cheio" onClick={() => abrir(null)}><Icone nome="mais" />Nova área</button>}>
      {!ligada && <p className="mb-4 rounded-loja bg-[var(--via-amarela)] px-4 py-3">A entrega está desligada: os clientes só podem retirar. <Link className="font-semibold underline" href={`/painel/${loja.slug}/funcionamento`}>Ligar entrega</Link></p>}
      {!f && <div className="mb-3 empty:hidden"><Aviso recado={recado} /></div>}
      <ul className="mb-6 divide-y divide-linha overflow-hidden rounded-loja bg-papel">
        {areas.map((a) => <li key={a.id}><button type="button" onClick={() => abrir(a)} className={`grid w-full grid-cols-[1fr_auto] gap-x-4 p-4 text-left hover:bg-fundo ${a.ativa ? '' : 'opacity-60'}`}><span><strong>{a.nome}</strong>{!a.ativa && ' (desligada)'}<span className="block text-sm text-tinta2">{alcance(a)}</span></span><span className="text-right"><strong>{a.taxa == null ? 'A combinar' : a.taxa ? reais(a.taxa) : 'Grátis'}</strong><span className="block text-sm text-tinta2">{[a.prazo, a.minimo > 0 && `mínimo ${reais(a.minimo)}`].filter(Boolean).join(', ')}</span></span></button></li>)}
        {!areas.length && <li className="p-5 text-tinta2">Sem nenhuma área, os clientes só conseguem escolher a retirada.</li>}
      </ul>
      <Testar areas={areas} />
      <Folha aberta={!!f} aoFechar={() => setF(null)} titulo={f?.id ? 'Editar área' : 'Nova área'}>
        {f && <form className="flex min-h-0 flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); const { textoBairros, ...d } = f; executar(() => salvarArea(loja.slug, { ...d, taxa: combinar ? null : (d.taxa ?? -1), bairros: textoBairros.split(/[\n,;]/).map((b) => b.trim()).filter(Boolean) }), 'Área salva', () => setF(null)) }}>
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div role="radiogroup" aria-label="Tipo de área" className="grid grid-cols-2 gap-2">{TIPOS.map(([t, nome, d]) => <button key={t} type="button" role="radio" aria-checked={f.tipo === t} onClick={() => m({ tipo: t, envio: t === 'uf' ? true : f.envio })} className={`rounded-loja border-2 bg-papel p-3 text-left ${f.tipo === t ? 'border-primaria' : 'border-transparent'}`}><strong className="block">{nome}</strong><span className="text-sm text-tinta2">{d}</span></button>)}</div>
            <Campo rotulo="Nome da área"><input className="campo" required maxLength={60} placeholder="Centro e arredores" value={f.nome} onChange={(e) => m({ nome: e.target.value })} /></Campo>
            {(f.tipo === 'bairro' || f.tipo === 'cidade') && <Campo rotulo="Cidade"><input className="campo" required maxLength={80} value={f.cidade} onChange={(e) => m({ cidade: e.target.value })} /></Campo>}
            {f.tipo === 'bairro' && <Campo rotulo="Bairros, um por linha"><textarea className="campo min-h-28" required value={f.textoBairros} onChange={(e) => m({ textoBairros: e.target.value })} /></Campo>}
            {f.tipo === 'cep' && <div className="grid grid-cols-2 gap-3"><Campo rotulo="CEP inicial"><input className="campo" inputMode="numeric" required value={mostrarCep(f.cepIni)} onChange={(e) => m({ cepIni: digitos(e.target.value).slice(0, 8) })} /></Campo><Campo rotulo="CEP final"><input className="campo" inputMode="numeric" required value={mostrarCep(f.cepFim)} onChange={(e) => m({ cepFim: digitos(e.target.value).slice(0, 8) })} /></Campo></div>}
            {f.tipo === 'uf' && <fieldset><legend className="rotulo">Estados</legend><div className="flex flex-wrap gap-1.5">{UFS.map((u) => <button key={u} type="button" aria-pressed={f.ufs.includes(u)} onClick={() => m({ ufs: f.ufs.includes(u) ? f.ufs.filter((x) => x !== u) : [...f.ufs, u] })} className={`min-h-11 min-w-12 rounded-loja font-semibold ${f.ufs.includes(u) ? 'bg-primaria text-sobre' : 'bg-papel'}`}>{u}</button>)}<button type="button" className="min-h-11 px-3 underline" onClick={() => m({ ufs: f.ufs.length === 27 ? [] : UFS })}>{f.ufs.length === 27 ? 'Limpar' : 'Todos'}</button></div></fieldset>}
            <Interruptor rotulo="Valor a combinar" detalhe="O pedido chega sem a taxa e vocês combinam pelo WhatsApp." ligado={combinar} aoMudar={setCombinar} />
            <div className="grid grid-cols-2 gap-3">{!combinar && <Campo rotulo="Taxa" ajuda="Use 0 para grátis."><Dinheiro required valor={f.taxa} aoMudar={(taxa) => m({ taxa })} /></Campo>}<Campo rotulo="Pedido mínimo"><Dinheiro valor={f.minimo} aoMudar={(v) => m({ minimo: v ?? 0 })} /></Campo></div>
            <Campo rotulo="Prazo"><input className="campo" maxLength={40} placeholder={f.envio ? '3 a 7 dias úteis' : '30 a 45 min'} value={f.prazo} onChange={(e) => m({ prazo: e.target.value })} /></Campo>
            <Interruptor rotulo="Envio por correio ou transportadora" detalhe='Usa o status "Enviado", com código de rastreio, em vez de "Saiu para entrega".' ligado={f.envio} aoMudar={(envio) => m({ envio })} />
            <Interruptor rotulo="Área ligada" ligado={f.ativa} aoMudar={(ativa) => m({ ativa })} />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-linha bg-papel p-4"><Aviso recado={recado} />{!loja.leitura && <><button className="botao-cheio flex-1" disabled={indo}>Salvar área</button>{f.id && <Confirmar pergunta="Excluir?" sim="Excluir" acao={() => executar(() => excluirArea(loja.slug, f.id!), 'Área excluída', () => setF(null))}>Excluir</Confirmar>}</>}</div>
        </form>}
      </Folha>
    </Pagina>
  )
}

/** Mostra ao lojista o que o cliente veria com um CEP real, antes de divulgar. */
function Testar({ areas }: { areas: Area[] }) {
  const [cep, setCep] = useState('')
  const [r, setR] = useState<{ ok: boolean; texto: string } | null>(null)
  async function testar(e: React.FormEvent) {
    e.preventDefault()
    const v = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((x) => x.json()).catch(() => null)
    if (!v || v.erro) return setR({ ok: false, texto: 'CEP não encontrado. Confira os números.' })
    const a = acharArea(areas, { cep, bairro: v.bairro ?? '', cidade: v.localidade ?? '', uf: v.uf ?? '' })
    const lugar = [v.bairro, v.localidade].filter(Boolean).join(', ')
    setR(a ? { ok: true, texto: `${lugar}: área "${a.nome}", ${a.taxa == null ? 'envio a combinar' : a.taxa ? reais(a.taxa) : 'entrega grátis'}${a.prazo ? `, ${a.prazo}` : ''}.` } : { ok: false, texto: `${lugar}: fora das suas áreas. O cliente só pode retirar.` })
  }
  return <Bloco titulo="Testar um CEP" descricao="Veja a taxa que o cliente encontraria."><form className="flex flex-wrap gap-2" onSubmit={testar}><input className="campo max-w-40" aria-label="CEP" inputMode="numeric" placeholder="00000-000" value={mostrarCep(cep)} onChange={(e) => setCep(digitos(e.target.value).slice(0, 8))} /><button className="botao-linha" disabled={cep.length !== 8}>Testar</button></form><Aviso recado={r} /></Bloco>
}
