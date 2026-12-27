import type { Metadata } from 'next'
import { Tematico } from '@/components/vitrine/Tematico'
import { Vitrine } from '@/components/vitrine/Vitrine'
import { linkLoja, urlBase } from '@/lib/links'
import { contaAtual } from '@/lib/sessao'
import { obterVitrine } from './dados'
import { Indisponivel } from './Indisponivel'

type P = { params: Promise<{ loja: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { dados: { loja } } = await obterVitrine((await params).loja)
  const descricao = loja.descricao || `Faça seu pedido na ${loja.nome}.`
  const img = loja.capa ?? loja.logo
  return {
    title: loja.nome, description: descricao, alternates: { canonical: linkLoja(loja.slug) },
    icons: loja.logo ? { icon: `/img/${loja.logo}?w=200`, apple: `/img/${loja.logo}?w=200` } : undefined,
    openGraph: { title: loja.nome, description: descricao, siteName: loja.nome, url: linkLoja(loja.slug), locale: 'pt_BR', type: 'website', images: img ? [{ url: `${urlBase()}/img/${img}?f=jpg`, width: 1200, height: 630 }] : undefined },
    twitter: { card: 'summary_large_image' },
  }
}

export default async function PaginaLoja({ params }: P) {
  const { suspensa, dados } = await obterVitrine((await params).loja)
  if (suspensa) return <Indisponivel loja={dados.loja} />
  const conta = await contaAtual(dados.loja.id, dados.loja.slug)
  return <Tematico tema={dados.loja.tema}><Vitrine dados={dados} conta={conta && { nome: conta.nome, telefone: conta.telefone, enderecos: conta.enderecos }} /></Tematico>
}
