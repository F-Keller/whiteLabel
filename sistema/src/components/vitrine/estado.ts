'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { calcular, type Calculo } from '@/lib/calculo'
import { acharArea } from '@/lib/entrega'
import { momentoNaLoja, situacaoHorario } from '@/lib/horario'
import type { DadosVitrine, Endereco, Produto, Regra } from '@/lib/tipos'

export type ItemSacola = { uid: string; produtoId: string; variacaoId: string | null; adicionais: Record<string, number>; observacao: string; quantidade: number }
export type Cliente = { nome: string; telefone: string; endereco: Endereco }
export const ENDERECO_VAZIO: Endereco = { cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', referencia: '' }

export function lerLocal<T>(chave: string, padrao: T): T {
  try { return JSON.parse(localStorage.getItem(chave) ?? '') ?? padrao } catch { return padrao }
}
export function gravarLocal(chave: string, v: unknown) {
  try { v == null ? localStorage.removeItem(chave) : localStorage.setItem(chave, JSON.stringify(v)) } catch { /* navegação privada */ }
}

export function detalhar(p: Produto, i: Pick<ItemSacola, 'variacaoId' | 'adicionais'>) {
  const variacao = p.variacoes.find((v) => v.id === i.variacaoId) ?? null
  const adicionais = p.grupos.flatMap((g) => g.itens).filter((a) => i.adicionais[a.id]).map((a) => ({ ...a, quantidade: i.adicionais[a.id] }))
  return { variacao, adicionais, preco: variacao?.preco ?? p.preco, extra: adicionais.reduce((s, a) => s + a.preco * a.quantidade, 0) }
}
/** O item guardado no aparelho ainda existe e respeita as regras atuais do produto? */
function valido(p: Produto | undefined, i: ItemSacola) {
  if (!p || p.esgotado) return false
  if (p.variacoes.length && !p.variacoes.some((v) => v.id === i.variacaoId && !v.esgotado)) return false
  const ids = new Set(p.grupos.flatMap((g) => g.itens.filter((a) => !a.esgotado).map((a) => a.id)))
  return Object.keys(i.adicionais).every((a) => ids.has(a)) && p.grupos.every((g) => {
    const n = g.itens.reduce((s, a) => s + (i.adicionais[a.id] ?? 0), 0)
    return n >= g.minimo && n <= g.maximo
  })
}
export const limiteDe = (p: Produto, variacaoId: string | null) => Math.min(99, (p.variacoes.length ? p.variacoes.find((v) => v.id === variacaoId)?.estoque : p.estoque) ?? 99)

export function useMomento(fuso: string) {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 30_000); return () => clearInterval(t) }, [])
  return useMemo(() => momentoNaLoja(fuso, agora), [fuso, agora])
}

export function useSacola(dados: DadosVitrine) {
  const { loja, produtos, regras, areas } = dados
  const chave = `sacola:${loja.slug}`
  const [itens, setItens] = useState<ItemSacola[]>([])
  const [cupom, setCupom] = useState<Regra | null>(null)
  const [usos, setUsos] = useState({ total: 0, cliente: 0 })
  const [tipo, setTipo] = useState<'entrega' | 'retirada'>(loja.entregaAtiva ? 'entrega' : 'retirada')
  const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO)
  const [pronta, setPronta] = useState(false)
  const [removidos, setRemovidos] = useState(0)
  const momento = useMomento(loja.fuso)
  const situacao = situacaoHorario(loja.horarios, momento)

  useEffect(() => { setItens(lerLocal<ItemSacola[]>(chave, [])); setPronta(true) }, [chave])
  useEffect(() => { if (pronta) gravarLocal(chave, itens.length ? itens : null) }, [chave, itens, pronta])
  // Tira da sacola o que a loja deixou de vender, avisando o cliente.
  useEffect(() => {
    if (!pronta) return
    setItens((atual) => {
      const ficam = atual.filter((i) => valido(produtos.find((p) => p.id === i.produtoId), i))
      if (ficam.length !== atual.length) setRemovidos(atual.length - ficam.length)
      return ficam.length === atual.length ? atual : ficam
    })
  }, [pronta, produtos])

  const linhas = useMemo(() => itens.flatMap((i) => { const p = produtos.find((x) => x.id === i.produtoId); return p ? [{ item: i, produto: p, ...detalhar(p, i) }] : [] }), [itens, produtos])
  const area = useMemo(() => (tipo === 'entrega' ? acharArea(areas, endereco) : null), [areas, endereco, tipo])
  const calculo: Calculo = useMemo(() => calcular({
    itens: linhas.map((l) => ({ produtoId: l.produto.id, categoriaId: l.produto.categoriaId, preco: l.preco, adicionais: l.extra, quantidade: l.item.quantidade })),
    regras, cupom, usosCupom: usos, entrega: area && { areaId: area.id, taxa: area.taxa },
    metodos: { ...loja.pagamentos[tipo], pix: loja.pagamentos[tipo].pix && loja.temPix }, momento,
  }), [linhas, regras, cupom, usos, area, loja, tipo, momento])

  const adicionar = useCallback((n: Omit<ItemSacola, 'uid'>) => setItens((atual) => {
    const igual = atual.find((i) => i.produtoId === n.produtoId && i.variacaoId === n.variacaoId && i.observacao === n.observacao && JSON.stringify(i.adicionais) === JSON.stringify(n.adicionais))
    return igual ? atual.map((i) => (i === igual ? { ...i, quantidade: Math.min(99, i.quantidade + n.quantidade) } : i)) : [...atual, { ...n, uid: crypto.randomUUID() }]
  }), [])
  const mudarQuantidade = useCallback((uid: string, q: number) => setItens((a) => (q < 1 ? a.filter((i) => i.uid !== uid) : a.map((i) => (i.uid === uid ? { ...i, quantidade: q } : i)))), [])
  const esvaziar = useCallback(() => { setItens([]); setCupom(null) }, [])

  return {
    itens, linhas, calculo, area, tipo, setTipo, endereco, setEndereco, cupom, setCupom, setUsos, adicionar, mudarQuantidade, esvaziar, situacao, momento, removidos, setRemovidos,
    quantidade: itens.reduce((s, i) => s + i.quantidade, 0), podePedir: !loja.pausada && (situacao.aberta || loja.aceitaForaHorario),
  }
}
export type Sacola = ReturnType<typeof useSacola>
