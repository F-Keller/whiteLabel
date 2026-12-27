'use client'
import { Preco } from '@/components/ui/NumeroAnimado'
import { calcular } from '@/lib/calculo'
import { reais } from '@/lib/dinheiro'
import type { Momento } from '@/lib/horario'
import type { EstiloCartao, Produto, Regra } from '@/lib/tipos'

const METODOS = { dinheiro: true, debito: true, credito: true, pix: true }
export function precoVitrine(p: Produto, regras: Regra[], momento: Momento) {
  const um = (preco: number) => calcular({ itens: [{ produtoId: p.id, categoriaId: p.categoriaId, preco, adicionais: 0, quantidade: 1 }], regras, metodos: METODOS, momento }).linhas[0]
  const opcoes = (p.variacoes.length ? [...new Set(p.variacoes.filter((v) => !v.esgotado || p.esgotado).map((v) => v.preco ?? p.preco))] : [p.preco]).map(um)
  const menor = opcoes.reduce((a, b) => (b.precoUnit < a.precoUnit ? b : a))
  return { ...menor, aPartir: opcoes.some((o) => o.precoUnit !== menor.precoUnit) }
}
export function ValorProduto({ p, regras, momento, animado }: { p: Produto; regras: Regra[]; momento: Momento; animado?: boolean }) {
  const v = precoVitrine(p, regras, momento)
  return (
    <span className="relative flex flex-wrap items-baseline gap-x-2">
      <span className="font-semibold tabular-nums">{v.aPartir && <span className="text-sm font-normal text-tinta2">a partir de </span>}{animado ? <Preco valor={v.precoUnit} /> : reais(v.precoUnit)}</span>
      {v.precoUnit < v.precoOriginal && <s className="text-sm text-tinta2 tabular-nums"><span className="sr-only">Preço normal: </span>{reais(v.precoOriginal)}</s>}
    </span>
  )
}
export const foto = (id: string, w: 200 | 480 | 900) => `/img/${id}?w=${w}`

type Props = { p: Produto; estilo: EstiloCartao; regras: Regra[]; momento: Momento; abrir: (p: Produto) => void; prioridade?: boolean }
export function Cartao({ p, estilo, regras, momento, abrir, prioridade }: Props) {
  const v = precoVitrine(p, regras, momento)
  const selo = p.esgotado ? 'Esgotado' : v.promocao
  const valor = <ValorProduto p={p} regras={regras} momento={momento} />
  const img = (classe: string, tamanhos: string) => p.imagem && (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={foto(p.imagem, 480)} srcSet={`${foto(p.imagem, 200)} 200w, ${foto(p.imagem, 480)} 480w, ${foto(p.imagem, 900)} 900w`} sizes={tamanhos} alt="" loading={prioridade ? 'eager' : 'lazy'} decoding="async"
      className={`${classe} object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] ${p.esgotado ? 'opacity-45 grayscale' : ''}`} />
  )
  if (estilo === 'grade') return (
    <button type="button" onClick={() => abrir(p)} className="group block w-full text-left">
      <span className="relative block aspect-4/5 overflow-hidden rounded-loja bg-suave">
        {!p.imagem && <span aria-hidden className="absolute inset-0 flex items-end p-4"><span className="line-clamp-6 font-titulo text-lg leading-snug text-destaque">{p.descricao || p.nome}</span></span>}
        {img('absolute inset-0 size-full', '(min-width:1024px) 260px, (min-width:640px) 33vw, 50vw')}
        {selo && <span className="absolute left-2 top-2 rounded-[calc(var(--cantos)*.7)] bg-primaria px-2 py-1 text-xs font-semibold text-sobre">{selo}</span>}
      </span>
      <span className="mt-2.5 block leading-snug">{p.nome}</span>
      {valor}
    </button>
  )
  if (estilo === 'cardapio') return (
    <button type="button" onClick={() => abrir(p)} className="group flex w-full items-start gap-4 py-4 text-left">
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2"><span className="font-titulo text-xl">{p.nome}</span><span aria-hidden className="mb-1 flex-1 border-b-2 border-dotted border-linha" />{valor}</span>
        <span className="mt-1 block max-w-prose text-tinta2">{p.descricao}</span>
        {selo && <span className="mt-1.5 inline-block text-sm font-semibold text-destaque">{selo}</span>}
      </span>
      {p.imagem && <span className="block size-20 shrink-0 overflow-hidden rounded-loja bg-suave">{img('size-full', '80px')}</span>}
    </button>
  )
  return (
    <button type="button" onClick={() => abrir(p)} className="group flex w-full items-stretch overflow-hidden rounded-loja bg-papel text-left">
      <span className="flex min-w-0 flex-1 flex-col p-4">
        <span className="text-lg font-semibold leading-tight">{p.nome}</span>
        <span className="mt-1 line-clamp-2 text-[.95rem] text-tinta2">{p.descricao}</span>
        <span className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3">{valor}{selo && <span className="rounded-full bg-suave px-2.5 py-0.5 text-xs font-semibold text-destaque">{selo}</span>}</span>
      </span>
      {p.imagem && <span className="relative block w-32 shrink-0 overflow-hidden bg-suave sm:w-36">{img('absolute inset-0 size-full', '144px')}</span>}
    </button>
  )
}
