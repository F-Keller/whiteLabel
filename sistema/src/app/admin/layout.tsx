import type { Metadata } from 'next'
import { sair } from '@/app/entrar/acoes'
import { Abas } from '@/components/admin/Abas'
import { NOME_SISTEMA } from '@/lib/links'
import { exigirAdmin } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Administração', robots: { index: false } }
export const dynamic = 'force-dynamic'
export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const u = await exigirAdmin()
  return (
    <div className="sistema min-h-dvh bg-fundo font-texto text-tinta">
      <header className="border-b border-linha bg-papel"><div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 py-2 sm:px-6"><strong className="text-xl tracking-tight">{NOME_SISTEMA}</strong><Abas /><form action={sair} className="ml-auto"><button className="min-h-11 font-semibold underline">Sair ({u.nome})</button></form></div></header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
