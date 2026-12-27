export const NOME_SISTEMA = process.env.NEXT_PUBLIC_NOME_SISTEMA || 'Balcão'
export const DOMINIO_LOJAS = process.env.NEXT_PUBLIC_DOMINIO_LOJAS || ''

export function urlBase() {
  const v = process.env.NEXT_PUBLIC_URL_BASE || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  return (v || 'http://localhost:3000').replace(/\/$/, '')
}
/** Endereço completo da loja, para divulgar. */
export const linkLoja = (slug: string, caminho = '') => (DOMINIO_LOJAS ? `https://${slug}.${DOMINIO_LOJAS}` : `${urlBase()}/${slug}`) + caminho
/** Endereço para navegar dentro da própria loja. */
export const caminhoLoja = (slug: string, caminho = '') => (DOMINIO_LOJAS ? caminho || '/' : `/${slug}${caminho}`)
