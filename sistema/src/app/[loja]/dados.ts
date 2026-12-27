import { notFound, permanentRedirect } from 'next/navigation'
import { cache } from 'react'
import { caminhoLoja, DOMINIO_LOJAS, linkLoja } from '@/lib/links'
import { slugValido } from '@/lib/texto'
import { acharLoja, carregarVitrine } from '@/lib/vitrine'

/** Carrega a loja do link. Se o link mudou, leva para o atual sem perder a página. */
export const obterVitrine = cache(async (slug: string, caminho = '') => {
  if (!slugValido(slug)) notFound()
  const l = await acharLoja(slug)
  if (!l) notFound()
  if (l.slug !== slug) permanentRedirect(DOMINIO_LOJAS ? linkLoja(l.slug, caminho) : caminhoLoja(l.slug, caminho))
  return carregarVitrine(l.id)
})
