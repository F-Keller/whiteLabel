'use client'
import { useMemo, useState } from 'react'
import { Icone } from '@/components/ui/Icone'
import { calcular } from '@/lib/calculo'
import { reais } from '@/lib/dinheiro'
import { DIAS, momentoNaLoja, somarDias } from '@/lib/horario'
import { type DadosVitrine, NOME_METODO } from '@/lib/tipos'
import { Campo, Interruptor } from './campos'

type Linha = { chave: string; quantidade: number }
/** Usa a mesma conta da loja e do servidor. O que aparece aqui é o que o cliente paga. */
export function Simulador({ dados }: { dados: DadosVitrine }) {
  const { loja, produtos, regras, areas } = dados
  const opcoes = useMemo(() => produtos.flatMap((p) => (p.variacoes.length ? p.variacoes.map((v) => ({ chave: `${p.id}:${v.id}`, nome: `${p.nome} (${Object.values(v.opcoes).join(', ')})`, p, preco: v.preco ?? p.preco })) : [{ chave: p.id, nome: p.nome, p, preco: p.preco }])), [produtos])
  const agora = momentoNaLoja(loja.fuso)
  const [linhas, setLinhas] = useState<Linha[]>(() => (opcoes[0] ? [{ chave: opcoes[0].chave, quantidade: 2 }] : []))
  const [area, setArea] = useState(areas[0]?.id ?? '')
  const [codigo, setCodigo] = useState('')
  const [dia, setDia] = useState(agora.dia)
  const [hora, setHora] = useState(agora.hora)
  const [desligadas, setDesligadas] = useState(false)
  const validas = linhas.flatMap((l) => { const o = opcoes.find((x) => x.chave === l.chave); return o ? [{ ...o, quantidade: l.quantidade }] : [] })
  const usadas = desligadas ? regras.map((r) => ({ ...r, ativa: true })) : regras
  const cupom = codigo ? usadas.find((r) => r.codigo === codigo) : null
  const a = areas.find((x) => x.id === area)
  const r = calcular({
    itens: validas.map((l) => ({ produtoId: l.p.id, categoriaId: l.p.categoriaId, preco: l.preco, adicionais: 0, quantidade: l.quantidade })), regras: usadas, cupom, entrega: a ? { areaId: a.id, taxa: a.taxa } : null,
    metodos: { ...loja.pagamentos[a ? 'entrega' : 'retirada'], pix: loja.pagamentos[a ? 'entrega' : 'retirada'].pix && loja.temPix }, momento: { data: somarDias(agora.data, (dia - agora.dia + 7) % 7), dia, hora: hora || '12:00' },
  })
  const mudar = (i: number, x: Partial<Linha>) => setLinhas(linhas.map((l, n) => (n === i ? { ...l, ...x } : l)))
  return (
    <section className="rounded-loja bg-papel p-4 xl:sticky xl:top-6">
      <h2 className="text-xl">Simulador</h2><p className="mb-4 text-tinta2">Monte uma sacola e veja o que o cliente pagaria.</p>
      <div className="space-y-2">{linhas.map((l, i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)_4.5rem_auto] gap-2"><select className="campo" aria-label="Produto" value={l.chave} onChange={(e) => mudar(i, { chave: e.target.value })}>{opcoes.map((o) => <option key={o.chave} value={o.chave}>{o.nome}, {reais(o.preco)}</option>)}</select><input className="campo" type="number" min={1} max={99} aria-label="Quantidade" value={l.quantidade} onChange={(e) => mudar(i, { quantidade: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })} /><button type="button" className="grid size-11 place-items-center" aria-label="Remover item" onClick={() => setLinhas(linhas.filter((_, n) => n !== i))}><Icone nome="lixo" /></button></div>)}</div>
      <button type="button" className="mt-2 min-h-11 font-semibold text-destaque disabled:opacity-50" disabled={!opcoes.length} onClick={() => setLinhas([...linhas, { chave: opcoes[0].chave, quantidade: 1 }])}>Adicionar item</button>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <Campo rotulo="Recebimento"><select className="campo" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Retirada na loja</option>{areas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></Campo>
        <Campo rotulo="Cupom"><select className="campo" value={codigo} onChange={(e) => setCodigo(e.target.value)}><option value="">Nenhum</option>{regras.filter((x) => x.codigo).map((x) => <option key={x.id} value={x.codigo!}>{x.codigo}</option>)}</select></Campo>
        <Campo rotulo="Dia"><select className="campo capitalize" value={dia} onChange={(e) => setDia(Number(e.target.value))}>{DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Campo>
        <Campo rotulo="Hora"><input type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} /></Campo>
      </div>
      <div className="mt-2"><Interruptor rotulo="Incluir regras desligadas" ligado={desligadas} aoMudar={setDesligadas} /></div>
      <div className="mt-3 space-y-1 border-t-2 border-dashed border-linha pt-3" aria-live="polite">
        {validas.map((l, i) => <div key={i} className="flex justify-between gap-3"><span>{l.quantidade}x {l.nome}{r.linhas[i].promocao && <span className="block text-sm font-semibold text-destaque">{r.linhas[i].promocao}</span>}</span><span className="text-right">{r.linhas[i].precoUnit < r.linhas[i].precoOriginal && <s className="mr-2 text-sm text-tinta2">{reais(r.linhas[i].precoOriginal * l.quantidade)}</s>}{reais(r.linhas[i].total)}</span></div>)}
        {r.descontos.map((d) => <div key={d.nome} className="flex justify-between text-destaque"><span>{d.nome}</span><span>-{reais(d.valor)}</span></div>)}
        {r.entrega && <div className="flex justify-between"><span>Entrega</span><span>{r.entrega.gratis && r.entrega.original != null && <s className="mr-2 text-sm text-tinta2">{reais(r.entrega.original)}</s>}{r.entrega.valor == null ? 'a combinar' : r.entrega.valor ? reais(r.entrega.valor) : 'grátis'}</span></div>}
        <div className="flex justify-between pt-1 text-xl font-bold"><span>Total</span><span>{reais(r.total)}</span></div>
        {r.cupom?.motivo && <p className="rounded-loja bg-[var(--via-amarela)] px-3 py-2 text-sm">{r.cupom.motivo}</p>}
        <ul className="pt-2 text-sm">{r.pagamentos.map((p) => <li key={p.metodo} className={`flex items-center gap-2 ${p.liberado ? '' : 'text-tinta2'}`}><Icone nome={p.liberado ? 'certo' : 'fechar'} tam={16} />{NOME_METODO[p.metodo]}{p.parcelas > 1 && ` em até ${p.parcelas}x`}{!p.liberado && ', bloqueado'}</li>)}</ul>
        {r.incentivos.map((i) => <p key={i.texto} className="text-sm text-tinta2">Aviso ao cliente: {i.texto}</p>)}
      </div>
    </section>
  )
}
