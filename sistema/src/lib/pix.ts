import { digitos, semAcento } from './texto'

const campo = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v
export function crc16(t: string) {
  let c = 0xffff
  for (const b of new TextEncoder().encode(t)) {
    c ^= b << 8
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff
  }
  return c.toString(16).toUpperCase().padStart(4, '0')
}
const limpo = (t: string, max: number) => semAcento(t).toUpperCase().replace(/[^A-Z0-9 .-]/g, '').slice(0, max).trim()

/** Deixa a chave no formato que o Pix exige, ou devolve null se não for uma chave. */
export function normalizarChave(chave: string): string | null {
  const c = chave.trim()
  if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase()
  if (c.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) && c.length <= 77 ? c.toLowerCase() : null
  if (c.startsWith('+')) return /^\+55\d{10,11}$/.test('+' + digitos(c)) ? '+' + digitos(c) : null
  const d = digitos(c)
  return cpfValido(d) || cnpjValido(d) ? d : null
}
function verificador(d: string, pesos: number[]) {
  const r = pesos.reduce((s, p, i) => s + p * Number(d[i]), 0) % 11
  return r < 2 ? 0 : 11 - r
}
const faixa = (de: number) => Array.from({ length: de - 1 }, (_, i) => de - i)
export const cpfValido = (d: string) => d.length === 11 && !/^(\d)\1+$/.test(d) && verificador(d, faixa(10)) === +d[9] && verificador(d, faixa(11)) === +d[10]
const P = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
export const cnpjValido = (d: string) => d.length === 14 && !/^(\d)\1+$/.test(d) && verificador(d, P) === +d[12] && verificador(d, [6, ...P]) === +d[13]

/** Pix copia e cola estático, no padrão BR Code do Banco Central. O dinheiro vai direto para a chave. */
export function pixCopiaECola(p: { chave: string; nome: string; cidade: string; valor: number; id: string }) {
  const corpo =
    campo('00', '01') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', p.chave)) +
    campo('52', '0000') + campo('53', '986') +
    (p.valor > 0 ? campo('54', (p.valor / 100).toFixed(2)) : '') +
    campo('58', 'BR') + campo('59', limpo(p.nome, 25) || 'LOJA') + campo('60', limpo(p.cidade, 15) || 'BRASIL') +
    campo('62', campo('05', p.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304'
  return corpo + crc16(corpo)
}
