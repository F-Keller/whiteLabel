import type { Metadata } from 'next'
import { Equipe } from '@/components/painel/Equipe'
import { listarEquipe } from '@/lib/painel'
import { acessoDono } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Equipe' }
export default async function PaginaEquipe({ params }: { params: Promise<{ slug: string }> }) {
  const { loja, usuario } = await acessoDono((await params).slug)
  return <Equipe membros={await listarEquipe(loja.id)} eu={usuario.id} />
}
