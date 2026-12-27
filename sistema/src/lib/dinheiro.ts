const f = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
/** Centavos -> "R$ 1.234,50" com espaço comum, para o texto do WhatsApp não quebrar. */
export const reais = (centavos: number) => f.format(centavos / 100).replace(/\u00a0/g, ' ')

/** "1.234,50", "1234.5" ou "R$ 12" -> centavos. Devolve null se não for um valor. */
export function centavos(texto: string): number | null {
  let t = texto.replace(/[R$\s\u00a0]/g, '')
  if (!t) return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Math.round(Number(t) * 100)
}
