import type { Metadata } from 'next'
import { Importar } from '@/components/painel/Importar'
import { acessoDono } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Importar produtos' }
export default async function PaginaImportar({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  return <Importar slug={loja.slug} />
}
