import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import { Aviso } from './acao'
import { comLoja, comoSistema } from './banco/conexao'
import { momentoNaLoja } from './horario'
import { situacaoDaLoja, type SituacaoLoja } from './assinatura'
import { abrirSessao, resumo, type TipoSessao } from './seguranca'
import type { Endereco, Papel, Segmento } from './tipos'

const OPCOES = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 30 * 86400 }
const nomeCookie = (slug: string) => `conta_${slug}`

async function donoDaSessao(tipo: TipoSessao, cookie: string) {
  const token = (await cookies()).get(cookie)?.value
  if (!token) return null
  const [s] = await comoSistema((t) => t.q<{ dono_id: string }>('select dono_id from app.sessoes where token_hash = $1 and tipo = $2 and expira_em > now()', [resumo(token), tipo]))
  return s?.dono_id ?? null
}
async function encerrar(cookie: string) {
  const c = await cookies()
  const token = c.get(cookie)?.value
  if (token) await comoSistema((t) => t.q('delete from app.sessoes where token_hash = $1', [resumo(token)]))
  c.delete(cookie)
}

export type Usuario = { id: string; nome: string; email: string; admin: boolean }
export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  const id = await donoDaSessao('usuario', 'sessao')
  if (!id) return null
  const [u] = await comoSistema((t) => t.q<Usuario>('select id, nome, email, admin from app.usuarios where id = $1', [id]))
  return u ?? null
})
export async function entrarUsuario(id: string) {
  const token = await comoSistema((t) => abrirSessao(t, 'usuario', id))
  ;(await cookies()).set('sessao', token, OPCOES)
}
export const sairUsuario = () => encerrar('sessao')

export async function exigirAdmin(): Promise<Usuario> {
  const u = await usuarioAtual()
  if (!u) redirect('/entrar')
  if (!u.admin) notFound()
  return u
}

export type Acesso = { usuario: Usuario; papel: Papel; suporte: boolean; loja: { id: string; slug: string; nome: string; segmento: Segmento; fuso: string; situacao: SituacaoLoja; venceEm: string | null; demonstracao: boolean } }
/** Confere, a cada página e a cada ação, se a pessoa pode mexer nesta loja. */
export const acessoDaLoja = cache(async (slug: string): Promise<Acesso> => {
  const usuario = await usuarioAtual()
  if (!usuario) redirect('/entrar')
  const [l] = await comoSistema((t) => t.q(`select l.id, l.slug, l.nome, l.segmento, l.fuso, l.suspensa, l.demonstracao, l.teste_ate::text, l.vence_em::text, l.tolerancia_dias, m.papel
    from app.lojas l left join app.membros m on m.loja_id = l.id and m.usuario_id = $2 where l.slug = $1`, [slug, usuario.id]))
  if (!l || (!l.papel && !usuario.admin)) notFound()
  const situacao = situacaoDaLoja({ suspensa: l.suspensa, demonstracao: l.demonstracao, testeAte: l.teste_ate, venceEm: l.vence_em, tolerancia: l.tolerancia_dias }, momentoNaLoja(l.fuso).data)
  return { usuario, papel: l.papel ?? 'dono', suporte: !l.papel, loja: { id: l.id, slug: l.slug, nome: l.nome, segmento: l.segmento, fuso: l.fuso, situacao, venceEm: l.vence_em ?? l.teste_ate, demonstracao: l.demonstracao } }
})
/** Páginas que só o dono abre. */
export async function acessoDono(slug: string): Promise<Acesso> {
  const a = await acessoDaLoja(slug)
  if (a.papel !== 'dono') redirect(`/painel/${a.loja.slug}`)
  return a
}
/** Para ações que alteram dados: loja suspensa fica só para leitura e atendente não mexe no que é do dono. */
export async function podeAlterar(slug: string, papel: Papel = 'dono'): Promise<Acesso> {
  const a = await acessoDaLoja(String(slug))
  if (papel === 'dono' && a.papel !== 'dono') throw new Aviso('Só o dono da loja pode fazer esta alteração.')
  if (a.loja.situacao === 'suspensa' && !a.usuario.admin) throw new Aviso('A loja está suspensa e só permite consulta.')
  return a
}
export const autorDe = (a: Acesso) => (a.suporte ? `${a.usuario.nome} (suporte)` : a.usuario.nome)

export type Conta = { id: string; nome: string; telefone: string; email: string; enderecos: Endereco[] }
export async function contaAtual(lojaId: string, slug: string): Promise<Conta | null> {
  const id = await donoDaSessao('conta', nomeCookie(slug))
  if (!id) return null
  const [c] = await comLoja(lojaId, (t) => t.q<Conta>('select id, nome, telefone, email, enderecos from app.contas where id = $1', [id]))
  return c ?? null
}
export async function entrarConta(slug: string, id: string) {
  const token = await comoSistema((t) => abrirSessao(t, 'conta', id))
  ;(await cookies()).set(nomeCookie(slug), token, OPCOES)
}
export const sairConta = (slug: string) => encerrar(nomeCookie(slug))
