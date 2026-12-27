export const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
export const digitos = (t: string) => t.replace(/\D/g, '')

export const RESERVADOS = new Set(['admin', 'painel', 'api', 'entrar', 'sair', 'senha', 'entrega', 'img', 'previa', 'www', 'app',
  'conta', 'pedido', 'politicas', 'ajuda', 'suporte', 'sobre', 'planos', 'static', 'favicon', 'robots', 'sitemap'])
export const criarSlug = (nome: string) => semAcento(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '')
export const slugValido = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length >= 2 && s.length <= 50 && !RESERVADOS.has(s)

/** Telefone brasileiro com DDD, só dígitos, sem 55. Null se for inválido. */
export function telefoneBr(t: string): string | null {
  let d = digitos(t)
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2)
  return /^[1-9]\d(9\d{8}|[2-8]\d{7})$/.test(d) ? d : null
}
export function mostrarTelefone(d: string) {
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d
}
export const mostrarCep = (c: string) => (c.length === 8 ? `${c.slice(0, 5)}-${c.slice(5)}` : c)
