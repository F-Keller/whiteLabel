import type { Metadata } from 'next'
import { Areas } from '@/components/painel/Areas'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDono } from '@/lib/sessao'
import { lerTudo } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Entrega' }
export default async function PaginaEntrega({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const d = await comLoja(loja.id, lerTudo)
  return <Areas areas={d.areas} cidade={d.loja.empresa.cidade ?? ''} ligada={d.loja.entregaAtiva} />
}
