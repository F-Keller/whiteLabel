import type { Metadata } from 'next'
import { Aparencia } from '@/components/painel/Aparencia'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDono } from '@/lib/sessao'
import { lerTudo } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Aparência' }
export default async function PaginaAparencia({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const { loja: l } = await comLoja(loja.id, lerTudo)
  return <Aparencia slug={l.slug} segmento={l.segmento} inicial={{ nome: l.nome, descricao: l.descricao, logo: l.logo, capa: l.capa, banners: l.banners, tema: l.tema, textos: { aviso: l.textos.aviso ?? '' } }} />
}
