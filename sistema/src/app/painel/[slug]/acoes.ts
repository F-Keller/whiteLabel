'use server'
import { revalidatePath } from 'next/cache'
import { Aviso, responder } from '@/lib/acao'
import { comLoja, comoSistema } from '@/lib/banco/conexao'
import { urlBase } from '@/lib/links'
import * as p from '@/lib/painel'
import { ajustarPedido, listarPedidos, mudarStatus, type Mudanca } from '@/lib/pedidos'
import { criarLinkSenha } from '@/lib/seguranca'
import { autorDe, podeAlterar } from '@/lib/sessao'
import type { Papel } from '@/lib/tipos'

const naLoja = <T,>(slug: string, papel: Papel, fn: (c: p.Ctx) => Promise<T>) => responder(async () => {
  const a = await podeAlterar(slug, papel)
  const r = await comLoja(a.loja.id, (t) => fn({ t, lojaId: a.loja.id, autor: autorDe(a) }))
  revalidatePath(`/painel/${a.loja.slug}`, 'layout')
  return r
})
const naEquipe = <T,>(slug: string, fn: (lojaId: string, autor: string) => Promise<T>) => responder(async () => {
  const a = await podeAlterar(slug)
  const r = await fn(a.loja.id, autorDe(a))
  revalidatePath(`/painel/${a.loja.slug}/equipe`)
  return r
})

export const mudarPedido = async (slug: string, id: string, m: Mudanca) => responder(async () => {
  const a = await podeAlterar(slug, 'atendente')
  const r = await mudarStatus(a.loja.id, String(id), { para: m.para, motivo: String(m.motivo ?? ''), rastreio: String(m.rastreio ?? ''), recebeu: m.recebeu === true }, 'loja', autorDe(a))
  if (!r.ok) throw new Aviso(r.erro!)
})
export const ajustar = async (slug: string, id: string, acao: Parameters<typeof ajustarPedido>[2]) => responder(async () => {
  const a = await podeAlterar(slug, 'atendente')
  const token = await ajustarPedido(a.loja.id, String(id), acao, autorDe(a))
  return token ? `${urlBase()}/entrega/${token}` : null
})
export const buscarEncerrados = async (slug: string, busca: string) => responder(async () => {
  const a = await podeAlterar(slug, 'atendente')
  return listarPedidos(a.loja.id, { abertos: busca ? undefined : false, busca: String(busca).slice(0, 60), limite: 60 })
})
export const pausar = async (slug: string, v: boolean) => naLoja(slug, 'atendente', (c) => p.pausar(c, v))
export const marcarEsgotado = async (slug: string, id: string, v: boolean) => naLoja(slug, 'atendente', (c) => p.marcarEsgotado(c, id, v))
export const bloquear = async (slug: string, tel: string, v: boolean) => naLoja(slug, 'atendente', (c) => p.bloquear(c, tel, v))

export const salvarCategoria = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarCategoria(c, d))
export const excluirCategoria = async (slug: string, id: string) => naLoja(slug, 'dono', (c) => p.excluirCategoria(c, id))
export const ordenar = async (slug: string, tabela: 'categorias' | 'produtos', ids: string[]) => naLoja(slug, 'dono', (c) => p.ordenar(c, tabela, ids))
export const salvarProduto = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarProduto(c, d))
export const excluirProduto = async (slug: string, id: string) => naLoja(slug, 'dono', (c) => p.excluirProduto(c, id))
export const importar = async (slug: string, texto: string) => naLoja(slug, 'dono', (c) => p.importarProdutos(c, texto))
export const salvarArea = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarArea(c, d))
export const excluirArea = async (slug: string, id: string) => naLoja(slug, 'dono', (c) => p.excluirArea(c, id))
export const salvarFuncionamento = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarFuncionamento(c, d))
export const salvarPagamento = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarPagamento(c, d))
export const salvarEmpresa = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarEmpresa(c, d))
export const salvarAparencia = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarAparencia(c, d))
export const salvarRegra = async (slug: string, d: unknown) => naLoja(slug, 'dono', (c) => p.salvarRegra(c, d))
export const ligarRegra = async (slug: string, id: string, v: boolean) => naLoja(slug, 'dono', (c) => p.ligarRegra(c, id, v))
export const excluirRegra = async (slug: string, id: string) => naLoja(slug, 'dono', (c) => p.excluirRegra(c, id))
export const apagarCliente = async (slug: string, tel: string) => naLoja(slug, 'dono', (c) => p.apagarDadosDoCliente(c, tel))
export const senhaDoCliente = async (slug: string, contaId: string) => responder(async () => {
  const a = await podeAlterar(slug)
  const conta = await comLoja(a.loja.id, (t) => p.linkSenhaDoCliente({ t, lojaId: a.loja.id, autor: autorDe(a) }, contaId))
  const token = await comoSistema((t) => criarLinkSenha(t, 'conta', conta.id))
  return { telefone: conta.telefone, nome: conta.nome, link: `${urlBase()}/senha/${token}` }
})
export const convidar = async (slug: string, d: unknown) => naEquipe(slug, async (l, autor) => { const r = await p.convidar(l, autor, d); return { nome: r.nome, link: `${urlBase()}/senha/${r.token}` } })
export const novaSenhaMembro = async (slug: string, id: string) => naEquipe(slug, async (l, autor) => `${urlBase()}/senha/${await p.novaSenhaMembro(l, autor, id)}`)
export const mudarMembro = async (slug: string, id: string, papel: Papel | null) => naEquipe(slug, (l, autor) => p.mudarMembro(l, autor, id, papel))
