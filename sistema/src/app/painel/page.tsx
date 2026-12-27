import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { sair } from '@/app/entrar/acoes'
import { comoSistema } from '@/lib/banco/conexao'
import { usuarioAtual } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Suas lojas', robots: { index: false } }

export default async function SuasLojas() {
  const u = await usuarioAtual()
  if (!u) redirect('/entrar')
  const lojas = await comoSistema((t) => t.q<{ slug: string; nome: string }>('select l.slug, l.nome from app.membros m join app.lojas l on l.id = m.loja_id where m.usuario_id = $1 order by l.nome', [u.id]))
  if (u.admin && !lojas.length) redirect('/admin')
  if (lojas.length === 1) redirect(`/painel/${lojas[0].slug}`)
  return (
    <main className="sistema min-h-dvh bg-fundo p-6 font-texto text-tinta"><div className="mx-auto max-w-md">
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Suas lojas</h1>
      {lojas.length ? <ul className="space-y-2">{lojas.map((l) => <li key={l.slug}><Link href={`/painel/${l.slug}`} className="block rounded-loja bg-papel p-5 text-lg font-semibold">{l.nome}</Link></li>)}</ul> : <p>Você ainda não faz parte de nenhuma loja. Peça ao dono para convidar o seu e-mail.</p>}
      <form action={sair} className="mt-6"><button className="botao-linha">Sair</button></form>
    </div></main>
  )
}
