import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EditarProduto } from '@/components/painel/EditarProduto'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDono } from '@/lib/sessao'
import { lerTudo } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Produto' }
export default async function PaginaProduto({ params, searchParams }: { params: Promise<{ slug: string; id: string }>; searchParams: Promise<{ categoria?: string; copiar?: string }> }) {
  const { slug, id } = await params
  const { categoria, copiar } = await searchParams
  const { loja } = await acessoDono(slug)
  const { categorias, produtos } = await comLoja(loja.id, lerTudo)
  const produto = produtos.find((p) => p.id === (id === 'novo' ? copiar : id)) ?? null
  if (id !== 'novo' && !produto) notFound()
  return <EditarProduto key={`${id}-${copiar}`} slug={loja.slug} segmento={loja.segmento} produto={produto} copia={id === 'novo'} categorias={categorias} categoriaInicial={categoria} comAdicionais={produtos.filter((p) => p.grupos.length && p.id !== id).map((p) => ({ id: p.id, nome: p.nome, grupos: p.grupos }))} />
}
