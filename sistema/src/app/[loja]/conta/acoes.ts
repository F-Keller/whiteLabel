'use server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { Aviso, responder } from '@/lib/acao'
import { comLoja } from '@/lib/banco/conexao'
import { caminhoLoja } from '@/lib/links'
import { esquemaEndereco } from '@/lib/pedidos'
import { conferirSenha, criarHash, dentroDoLimite } from '@/lib/seguranca'
import { contaAtual, entrarConta, sairConta } from '@/lib/sessao'
import { telefoneBr } from '@/lib/texto'
import { acharLoja } from '@/lib/vitrine'

const loja = async (slug: string) => { const l = await acharLoja(String(slug)); if (!l) throw new Aviso('Loja não encontrada.'); return l }
const ip = async () => { const h = await headers(); return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local' }
const acesso = z.object({ email: z.email('Informe um e-mail válido.').trim().toLowerCase(), senha: z.string().min(8, 'A senha precisa de pelo menos 8 caracteres.').max(200) })
const ler = <T,>(e: z.ZodType<T>, v: unknown): T => { const r = e.safeParse(v); if (!r.success) throw new Aviso(r.error.issues[0].message); return r.data }

export const entrar = async (slug: string, dados: unknown) => responder(async () => {
  const l = await loja(slug)
  const { email, senha } = ler(acesso, dados)
  if (!(await dentroDoLimite(`conta:${l.id}:${email}:${await ip()}`, 10, 15))) throw new Aviso('Muitas tentativas. Espere 15 minutos.')
  const [c] = await comLoja(l.id, (t) => t.q('select id, senha_hash from app.contas where email = $1', [email]))
  if (!(await conferirSenha(senha, c?.senha_hash))) throw new Aviso('E-mail ou senha não conferem.')
  await entrarConta(l.slug, c.id)
})
export const criar = async (slug: string, dados: unknown) => responder(async () => {
  const l = await loja(slug)
  const d = ler(acesso.extend({ nome: z.string().trim().min(2, 'Informe seu nome.').max(80), telefone: z.string() }), dados)
  const telefone = telefoneBr(d.telefone)
  if (!telefone) throw new Aviso('Informe seu WhatsApp com DDD.')
  if (!(await dentroDoLimite(`criar:${l.id}:${await ip()}`, 8, 60))) throw new Aviso('Muitas tentativas. Espere um pouco.')
  const hash = await criarHash(d.senha)
  const [c] = await comLoja(l.id, (t) => t.q('insert into app.contas (loja_id, nome, telefone, email, senha_hash) values ($1,$2,$3,$4,$5) on conflict (loja_id, email) do nothing returning id', [l.id, d.nome, telefone, d.email, hash]))
  if (!c) throw new Aviso('Já existe uma conta com este e-mail. Entre com a sua senha.')
  await entrarConta(l.slug, c.id)
})
export const salvarEnderecos = async (slug: string, lista: unknown) => responder(async () => {
  const l = await loja(slug)
  const c = await contaAtual(l.id, l.slug)
  if (!c) throw new Aviso('Entre na sua conta de novo.')
  const e = ler(z.array(esquemaEndereco).max(10), lista)
  await comLoja(l.id, (t) => t.q('update app.contas set enderecos = $2::jsonb where id = $1', [c.id, JSON.stringify(e)]))
})
export async function sair(slug: string) {
  await sairConta(slug)
  redirect(caminhoLoja(slug, '/conta'))
}
export async function excluirConta(slug: string) {
  const l = await loja(slug)
  const c = await contaAtual(l.id, l.slug)
  if (c) await comLoja(l.id, (t) => t.q('delete from app.contas where id = $1', [c.id]))
  await sairConta(l.slug)
  redirect(caminhoLoja(l.slug))
}
