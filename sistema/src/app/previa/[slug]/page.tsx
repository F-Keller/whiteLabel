import type { Metadata } from 'next'
import { acessoDaLoja } from '@/lib/sessao'
import { carregarVitrine } from '@/lib/vitrine'
import { Previa } from './Previa'

export const metadata: Metadata = { title: 'Prévia', robots: { index: false } }
export default async function PaginaPrevia({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDaLoja((await params).slug)
  return <Previa dados={(await carregarVitrine(loja.id)).dados} />
}
