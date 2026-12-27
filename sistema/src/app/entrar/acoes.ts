'use server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Aviso, responder } from '@/lib/acao'
import { comoSistema, modoLocal } from '@/lib/banco/conexao'
import { ACESSOS_TESTE } from '@/lib/demo/criar'
import { conferirSenha, dentroDoLimite } from '@/lib/seguranca'
import { entrarUsuario, sairUsuario } from '@/lib/sessao'

const buscar = (email: string) => comoSistema((t) => t.q<{ id: string; admin: boolean; senha_hash: string | null }>('select id, admin, senha_hash from app.usuarios where email = $1', [email])).then((r) => r[0])

export async function entrar(_: unknown, f: FormData) {
  return responder(async () => {
    const email = String(f.get('email') ?? '').trim().toLowerCase().slice(0, 200)
    const h = await headers()
    const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    if (!(await dentroDoLimite(`entrar:${email}`, 10, 15)) || !(await dentroDoLimite(`entrar-ip:${ip}`, 40, 15))) throw new Aviso('Muitas tentativas. Espere 15 minutos.')
    const u = await buscar(email)
    if (!(await conferirSenha(String(f.get('senha') ?? '').slice(0, 200), u?.senha_hash))) throw new Aviso('E-mail ou senha não conferem.')
    await entrarUsuario(u.id)
    redirect(u.admin ? '/admin' : '/painel')
  })
}
/** Entrada com um clique, só no computador de quem está desenvolvendo. */
export async function entrarTeste(email: string) {
  if (!modoLocal() || process.env.VERCEL || !ACESSOS_TESTE.some((a) => a.email === email)) redirect('/entrar')
  const u = await buscar(email)
  if (!u) redirect('/entrar')
  await entrarUsuario(u.id)
  redirect(u.admin ? '/admin' : '/painel')
}
export async function sair() {
  await sairUsuario()
  redirect('/entrar')
}
