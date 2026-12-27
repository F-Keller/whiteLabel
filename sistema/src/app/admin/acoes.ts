'use server'
import { revalidatePath } from 'next/cache'
import { Aviso, responder } from '@/lib/acao'
import * as a from '@/lib/admin'
import { urlBase } from '@/lib/links'
import { usuarioAtual, type Usuario } from '@/lib/sessao'

const comoAdmin = <T,>(fn: (u: Usuario) => Promise<T>) => responder(async () => {
  const u = await usuarioAtual()
  if (!u?.admin) throw new Aviso('Entre de novo com o acesso de administração.')
  const r = await fn(u)
  revalidatePath('/admin', 'layout')
  return r
})
const link = (t: string | null) => t && `${urlBase()}/senha/${t}`

export const novaLoja = async (d: unknown) => comoAdmin(async (u) => { const r = await a.novaLoja(u.nome, d); return { id: r.id, link: link(r.token) } })
export const adicionarPessoa = async (loja: string, d: unknown) => comoAdmin(async (u) => link(await a.adicionarPessoa(u.nome, loja, d)))
export const senhaDaPessoa = async (loja: string, id: string) => comoAdmin(async (u) => link(await a.senhaDaPessoa(u.nome, loja, id))!)
export const mudarLink = async (loja: string, novo: string) => comoAdmin((u) => a.mudarLink(u.nome, loja, novo))
export const salvarCobranca = async (loja: string, d: unknown) => comoAdmin((u) => a.salvarCobranca(u.nome, loja, d))
export const registrarPagamento = async (loja: string, d: unknown) => comoAdmin((u) => a.registrarPagamento(u.nome, loja, d))
export const suspender = async (loja: string, v: boolean) => comoAdmin((u) => a.suspender(u.nome, loja, v))
export const excluirDemo = async (loja: string) => comoAdmin(() => a.excluirDemo(loja))
export const salvarPlano = async (d: unknown) => comoAdmin(() => a.salvarPlano(d))
