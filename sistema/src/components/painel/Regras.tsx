'use client'
import { useState } from 'react'
import { excluirRegra, ligarRegra, salvarRegra } from '@/app/painel/[slug]/acoes'
import { Folha } from '@/components/ui/Folha'
import { Icone, type NomeIcone } from '@/components/ui/Icone'
import { descrever, TIPOS_REGRA } from '@/lib/descricao'
import { DIAS } from '@/lib/horario'
import { type DadosVitrine, type Metodo, NOME_METODO, type Regra, type TipoRegra } from '@/lib/tipos'
import { Aviso, Campo, Confirmar, Dinheiro, Inteiro, Interruptor, Pagina, useAcao } from './campos'
import { useCentral } from './Central'
import { Simulador } from './Simulador'

const ICONE: Record<TipoRegra, NomeIcone> = { preco_item: 'sacola', desconto_valor: 'presente', cupom: 'cupom', entrega_gratis: 'moto', condicao_pagamento: 'ajustes' }
type Form = Omit<Regra, 'id'> & { id: string | null }
const nova = (tipo: TipoRegra): Form => ({
  id: null, tipo, nome: '', codigo: tipo === 'cupom' ? '' : null, ativa: true, inicio: null, fim: null, dias: [], horaIni: null, horaFim: null, minimo: 0, produtos: [], categorias: [], areas: [],
  descontoTipo: tipo === 'preco_item' ? 'preco' : tipo === 'desconto_valor' || tipo === 'cupom' ? 'percentual' : null, descontoValor: 0, soma: true, limiteTotal: null, limiteCliente: tipo === 'cupom' ? 1 : null,
  pagamento: tipo === 'condicao_pagamento' ? { metodo: 'credito', parcelas: 3, somenteAcima: false } : null,
})

export function Regras({ dados, usos }: { dados: DadosVitrine; usos: Record<string, number> }) {
  const { loja } = useCentral()
  const [f, setF] = useState<Form | null>(null)
  const [escolher, setEscolher] = useState(false)
  const { indo, recado, executar, setRecado } = useAcao()
  const tipos = Object.keys(TIPOS_REGRA) as TipoRegra[]
  const abrir = (r: Form) => { setRecado(null); setEscolher(false); setF(r) }
  return (
    <Pagina larga titulo="Promoções e cupons" acoes={!loja.leitura && <button type="button" className="botao-cheio" onClick={() => setEscolher(true)}><Icone nome="mais" />Nova regra</button>}>
      <div className="grid items-start gap-8 xl:grid-cols-[1fr_25rem]">
        <div>
          {!f && <div className="mb-3 empty:hidden"><Aviso recado={recado} /></div>}
          {tipos.map((t) => {
            const lista = dados.regras.filter((r) => r.tipo === t)
            if (!lista.length) return null
            return (
              <section key={t} className="mb-6"><h2 className="mb-2 text-xl">{TIPOS_REGRA[t].plural}</h2>
                <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">{lista.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 p-3 pr-4"><button type="button" onClick={() => abrir(r)} className={`min-w-0 flex-1 text-left ${r.ativa ? '' : 'opacity-60'}`}><strong className="block">{r.codigo ?? r.nome}</strong><span className="block text-sm text-tinta2">{descrever(r, dados)}{r.tipo === 'cupom' && `. Usado ${usos[r.id] ?? 0} ${usos[r.id] === 1 ? 'vez' : 'vezes'}`}</span></button>
                    <Interruptor soIcone rotulo={`${r.codigo ?? r.nome} ligada`} ligado={r.ativa} disabled={indo || loja.leitura} aoMudar={(v) => executar(() => ligarRegra(loja.slug, r.id, v), '')} /></li>
                ))}</ul>
              </section>
            )
          })}
          {!dados.regras.length && <p className="rounded-loja border-2 border-dashed border-linha p-6 text-tinta2">Nenhuma regra ainda. Um bom começo é um cupom de boas-vindas ou entrega grátis acima de um valor.</p>}
        </div>
        <Simulador dados={dados} />
      </div>
      <Folha aberta={escolher} aoFechar={() => setEscolher(false)} titulo="Nova regra"><ul className="space-y-2 overflow-y-auto p-4">{tipos.map((t) => <li key={t}><button type="button" onClick={() => abrir(nova(t))} className="flex w-full items-center gap-4 rounded-loja bg-papel p-4 text-left"><Icone nome={ICONE[t]} tam={26} /><span><strong className="block">{TIPOS_REGRA[t].nome}</strong><span className="text-sm text-tinta2">{TIPOS_REGRA[t].explica}</span></span></button></li>)}</ul></Folha>
      <Folha aberta={!!f} aoFechar={() => setF(null)} titulo={f ? `${f.id ? 'Editar' : 'Novo'}: ${TIPOS_REGRA[f.tipo].nome.toLowerCase()}` : ''}>
        {f && <Editor f={f} setF={setF} dados={dados} rodape={(
          <div className="space-y-2 border-t border-linha bg-papel p-4"><Aviso recado={recado} />
            {!loja.leitura && <div className="flex flex-wrap gap-2"><button className="botao-cheio flex-1" disabled={indo}>{f.id ? 'Salvar regra' : 'Salvar e ligar'}</button>
              {!f.id && <button type="button" className="botao-linha" disabled={indo} onClick={() => executar(() => salvarRegra(loja.slug, { ...f, ativa: false }), 'Regra salva desligada. Teste no simulador e ligue quando quiser.', () => setF(null))}>Salvar desligada</button>}
              {f.id && <Confirmar pergunta="Excluir a regra?" sim="Excluir" acao={() => executar(() => excluirRegra(loja.slug, f.id!), 'Regra excluída', () => setF(null))}>Excluir</Confirmar>}</div>}
          </div>
        )} enviar={() => executar(() => salvarRegra(loja.slug, f), 'Regra salva', () => setF(null))} />}
      </Folha>
    </Pagina>
  )
}

function Editor({ f, setF, dados, enviar, rodape }: { f: Form; setF: (f: Form) => void; dados: DadosVitrine; enviar: () => void; rodape: React.ReactNode }) {
  const m = (x: Partial<Form>) => setF({ ...f, ...x })
  const alternar = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v])
  const temDesconto = f.descontoTipo !== null
  const comAlvo = f.tipo === 'preco_item' || f.tipo === 'desconto_valor' || f.tipo === 'cupom'
  const tiposDesconto = ({ preco_item: ['preco', 'percentual', 'valor'], desconto_valor: ['percentual', 'valor'], cupom: ['percentual', 'valor', 'entrega'], entrega_gratis: [], condicao_pagamento: [] } as const)[f.tipo]
  const NOME_D = { preco: 'Preço fixo', percentual: 'Porcentagem', valor: 'Valor em reais', entrega: 'Entrega grátis' }
  const pilula = (ligada: boolean) => `min-h-11 rounded-loja border-2 px-3 font-semibold ${ligada ? 'border-primaria bg-suave' : 'border-linha bg-papel'}`
  const [quando, setQuando] = useState(!!(f.inicio || f.fim || f.horaIni || f.dias.length))
  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); enviar() }}>
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {f.tipo === 'cupom' && <Campo rotulo="Código que o cliente digita"><input className="campo text-lg font-bold uppercase tracking-wide" required minLength={3} maxLength={20} placeholder="BEMVINDO10" value={f.codigo ?? ''} onChange={(e) => { const codigo = e.target.value.toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, ''); m({ codigo, nome: f.nome && f.nome !== f.codigo ? f.nome : codigo }) }} /></Campo>}
        <Campo rotulo={f.tipo === 'preco_item' ? 'Nome da promoção, que o cliente vê' : f.tipo === 'desconto_valor' ? 'Nome do desconto, que o cliente vê' : 'Nome, só para você'}><input className="campo" required maxLength={60} placeholder={{ preco_item: 'Terça do X-Salada', desconto_valor: 'Desconto acima de R$ 100', cupom: 'Boas-vindas', entrega_gratis: 'Entrega grátis no Centro', condicao_pagamento: 'Parcelamento acima de R$ 150' }[f.tipo]} value={f.nome} onChange={(e) => m({ nome: e.target.value })} /></Campo>

        {temDesconto && <fieldset className="space-y-3"><legend className="rotulo">Desconto</legend><div className="flex flex-wrap gap-2">{tiposDesconto.map((d) => <button key={d} type="button" aria-pressed={f.descontoTipo === d} className={pilula(f.descontoTipo === d)} onClick={() => m({ descontoTipo: d, descontoValor: d === 'entrega' || f.descontoTipo === 'percentual' || d === 'percentual' ? 0 : f.descontoValor })}>{NOME_D[d]}</button>)}</div>
          {f.descontoTipo === 'percentual' ? <Campo rotulo="Porcentagem" className="max-w-40"><span className="relative block"><Inteiro required className="pr-9" valor={f.descontoValor || null} aoMudar={(v) => m({ descontoValor: Math.min(100, v ?? 0) })} /><span aria-hidden className="absolute right-3.5 top-1/2 -translate-y-1/2 text-tinta2">%</span></span></Campo>
            : f.descontoTipo !== 'entrega' && <Campo rotulo={f.descontoTipo === 'preco' ? 'Preço durante a promoção' : 'Valor do desconto'} className="max-w-48"><Dinheiro key={f.descontoTipo} required valor={f.descontoValor || null} aoMudar={(v) => m({ descontoValor: v ?? 0 })} /></Campo>}</fieldset>}

        {f.pagamento && <fieldset className="space-y-3"><legend className="rotulo">Forma de pagamento</legend>
          <div className="flex flex-wrap gap-2">{(Object.keys(NOME_METODO) as Metodo[]).map((x) => <button key={x} type="button" aria-pressed={f.pagamento!.metodo === x} className={pilula(f.pagamento!.metodo === x)} onClick={() => m({ pagamento: { ...f.pagamento!, metodo: x, parcelas: x === 'credito' ? f.pagamento!.parcelas : 1 } })}>{NOME_METODO[x]}</button>)}</div>
          {f.pagamento.metodo === 'credito' && <Campo rotulo="Parcelar em até" className="max-w-40"><select className="campo" value={f.pagamento.parcelas} onChange={(e) => m({ pagamento: { ...f.pagamento!, parcelas: Number(e.target.value) } })}>{Array.from({ length: 24 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}x</option>)}</select></Campo>}
          <Interruptor rotulo="Só aceitar acima do valor" detalhe="Ligado, esta forma fica bloqueada abaixo do valor mínimo. Desligado, ela continua liberada à vista." ligado={f.pagamento.somenteAcima} aoMudar={(somenteAcima) => m({ pagamento: { ...f.pagamento!, somenteAcima } })} /></fieldset>}

        <Campo rotulo={f.tipo === 'condicao_pagamento' || f.tipo === 'entrega_gratis' ? 'A partir de quanto em produtos' : 'Compra mínima'} ajuda={f.tipo === 'condicao_pagamento' ? 'Conta o valor dos produtos já com desconto, sem a entrega.' : 'Use 0 para valer sempre.'} className="max-w-56"><Dinheiro valor={f.minimo} aoMudar={(v) => m({ minimo: v ?? 0 })} /></Campo>

        {comAlvo && <Alvo f={f} m={m} dados={dados} />}
        {(f.tipo === 'entrega_gratis' || f.descontoTipo === 'entrega') && dados.areas.length > 0 && <fieldset><legend className="rotulo">Áreas de entrega</legend><p className="mb-2 text-sm text-tinta2">Sem escolher nenhuma, vale para todas.</p><div className="flex flex-wrap gap-2">{dados.areas.map((a) => <button key={a.id} type="button" aria-pressed={f.areas.includes(a.id)} className={pilula(f.areas.includes(a.id))} onClick={() => m({ areas: alternar(f.areas, a.id) })}>{a.nome}</button>)}</div></fieldset>}

        <div className="rounded-loja bg-papel p-3"><Interruptor rotulo="Só em alguns dias ou horários" ligado={quando} aoMudar={(v) => { setQuando(v); if (!v) m({ dias: [], inicio: null, fim: null, horaIni: null, horaFim: null }) }} />
          {quando && <div className="mt-3 space-y-4"><div className="flex flex-wrap gap-1.5" role="group" aria-label="Dias da semana">{DIAS.map((d, i) => <button key={d} type="button" aria-pressed={f.dias.includes(i)} aria-label={d} className={`${pilula(f.dias.includes(i))} capitalize`} onClick={() => m({ dias: alternar(f.dias, i).sort() })}>{d.slice(0, 3)}</button>)}</div>
            <div className="grid grid-cols-2 gap-3"><Campo rotulo="Das"><input type="time" className="campo" value={f.horaIni ?? ''} onChange={(e) => m({ horaIni: e.target.value || null })} /></Campo><Campo rotulo="Às"><input type="time" className="campo" value={f.horaFim ?? ''} onChange={(e) => m({ horaFim: e.target.value || null })} /></Campo>
              <Campo rotulo="Do dia"><input type="date" className="campo" value={f.inicio ?? ''} onChange={(e) => m({ inicio: e.target.value || null })} /></Campo><Campo rotulo="Até o dia"><input type="date" className="campo" value={f.fim ?? ''} onChange={(e) => m({ fim: e.target.value || null })} /></Campo></div></div>}
        </div>
        {f.tipo === 'cupom' && <><div className="grid grid-cols-2 gap-3"><Campo rotulo="Usos por cliente" ajuda="Pelo telefone. Vazio: sem limite."><Inteiro valor={f.limiteCliente} aoMudar={(limiteCliente) => m({ limiteCliente })} /></Campo><Campo rotulo="Usos no total" ajuda="Protege a loja se o cupom se espalhar."><Inteiro valor={f.limiteTotal} aoMudar={(limiteTotal) => m({ limiteTotal })} /></Campo></div></>}
        {(f.tipo === 'cupom' || f.tipo === 'desconto_valor') && f.descontoTipo !== 'entrega' && <Interruptor rotulo={f.tipo === 'cupom' ? 'Soma com outras promoções' : 'Vale também para itens em promoção'} detalhe={f.tipo === 'cupom' ? 'Desligado, o cliente fica com o que for melhor para ele.' : undefined} ligado={f.soma} aoMudar={(soma) => m({ soma })} />}
        <p className="rounded-loja bg-[var(--via-azul)] p-3"><strong>Resumo:</strong> {descrever({ ...f, id: '' }, dados)}.</p>
      </div>
      {rodape}
    </form>
  )
}

function Alvo({ f, m, dados }: { f: Form; m: (x: Partial<Form>) => void; dados: DadosVitrine }) {
  const [so, setSo] = useState(f.tipo === 'preco_item' || f.produtos.length + f.categorias.length > 0)
  const marcar = (campo: 'produtos' | 'categorias', id: string) => m({ [campo]: f[campo].includes(id) ? f[campo].filter((x) => x !== id) : [...f[campo], id] })
  return (
    <div className="rounded-loja bg-papel p-3">
      {f.tipo === 'preco_item' ? <p className="font-semibold">Produtos em promoção</p> : <Interruptor rotulo="Só para alguns produtos" ligado={so} aoMudar={(v) => { setSo(v); if (!v) m({ produtos: [], categorias: [] }) }} />}
      {so && <div className="mt-2 max-h-72 space-y-3 overflow-y-auto">{dados.categorias.map((c) => { const inteira = f.categorias.includes(c.id); return (
        <fieldset key={c.id}><label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-[var(--primaria)]" checked={inteira} onChange={() => marcar('categorias', c.id)} />{c.nome} (categoria inteira)</label>
          {!inteira && dados.produtos.filter((p) => p.categoriaId === c.id).map((p) => <label key={p.id} className="flex min-h-11 items-center gap-3 pl-6"><input type="checkbox" className="size-5 accent-[var(--primaria)]" checked={f.produtos.includes(p.id)} onChange={() => marcar('produtos', p.id)} />{p.nome}</label>)}</fieldset>) })}</div>}
    </div>
  )
}
