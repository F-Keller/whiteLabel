import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { modoLocal } from '@/lib/banco/conexao'
import { ACESSOS_TESTE } from '@/lib/demo/criar'
import { NOME_SISTEMA } from '@/lib/links'
import { usuarioAtual } from '@/lib/sessao'
import { entrarTeste } from './acoes'
import { Formulario } from './Formulario'

export const metadata: Metadata = { title: 'Entrar', robots: { index: false } }

export default async function Entrar() {
  const u = await usuarioAtual()
  if (u) redirect(u.admin ? '/admin' : '/painel')
  return (
    <main className="sistema grid min-h-dvh place-items-center bg-fundo p-4 font-texto text-tinta">
      <div className="w-full max-w-sm">
        <div className="comanda bg-papel px-6 pb-10 pt-7"><h1 className="mb-6 text-3xl font-bold tracking-tight">Entrar no {NOME_SISTEMA}</h1><Formulario /></div>
        {modoLocal() && !process.env.VERCEL && (
          <section className="mt-6 rounded-loja bg-[var(--via-amarela)] p-5"><h2 className="font-bold">Acessos de teste deste computador</h2><p className="mb-3 text-sm">Eles não existem na versão publicada.</p>
            <ul className="space-y-2">{ACESSOS_TESTE.map((a) => <li key={a.email}><form action={entrarTeste.bind(null, a.email)}><button className="flex min-h-12 w-full flex-col justify-center rounded-loja bg-papel px-4 py-2 text-left"><strong>Entrar como {a.nome}</strong><span className="text-sm text-tinta2">{a.papel}</span></button></form></li>)}</ul>
          </section>
        )}
      </div>
    </main>
  )
}
