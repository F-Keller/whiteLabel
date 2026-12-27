import type { Metadata } from 'next'
import { comoSistema } from '@/lib/banco/conexao'
import { linkLoja } from '@/lib/links'
import { resumo } from '@/lib/seguranca'
import { NovaSenha } from './NovaSenha'

export const metadata: Metadata = { title: 'Criar senha', robots: { index: false }, referrer: 'no-referrer' }

export default async function Senha({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const [l] = await comoSistema((t) => t.q(`select s.tipo, l.slug from app.links_senha s left join app.contas c on s.tipo = 'conta' and c.id = s.dono_id left join app.lojas l on l.id = c.loja_id
    where s.token_hash = $1 and s.usado_em is null and s.expira_em > now()`, [resumo(token)]))
  const destino = l?.slug ? linkLoja(l.slug, '/conta') : '/entrar'
  return (
    <main className="sistema grid min-h-dvh place-items-center bg-fundo p-4 font-texto text-tinta">
      <div className="comanda w-full max-w-sm bg-papel px-6 pb-10 pt-7">
        {l ? <NovaSenha token={token} destino={destino} /> : <><h1 className="text-2xl font-bold">Este link não vale mais</h1><p className="mt-2 text-tinta2">Cada link funciona uma vez e dura 3 dias. Peça um novo a quem enviou.</p></>}
      </div>
    </main>
  )
}
