import type { Metadata } from 'next'
import { Catalogo } from '@/components/painel/Catalogo'
import { comLoja } from '@/lib/banco/conexao'
import { VOCABULARIO } from '@/lib/modelos'
import { acessoDaLoja } from '@/lib/sessao'
import { lerTudo } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Catálogo' }
export default async function PaginaCatalogo({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDaLoja((await params).slug)
  const { categorias, produtos } = await comLoja(loja.id, lerTudo)
  return <Catalogo categorias={categorias} produtos={produtos} titulo={VOCABULARIO[loja.segmento].catalogo} />
}
