import type { Horario } from './tipos'

export type Momento = { data: string; dia: number; hora: string }
export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

export function momentoNaLoja(fuso: string, em = new Date()): Momento {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(em).map((x) => [x.type, x.value]))
  const data = `${p.year}-${p.month}-${p.day}`
  return { data, dia: new Date(`${data}T12:00:00Z`).getUTCDay(), hora: `${p.hour}:${p.minute}` }
}
export const somarDias = (data: string, n: number) => {
  const d = new Date(`${data}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Faixa que termina depois da meia-noite pertence ao dia em que começou. */
export function dentroDaFaixa(m: Momento, dia: number, ini: string, fim: string) {
  if (ini < fim) return m.dia === dia && m.hora >= ini && m.hora < fim
  return (m.dia === dia && m.hora >= ini) || (m.dia === (dia + 1) % 7 && m.hora < fim)
}

export function situacaoHorario(horarios: Horario[], m: Momento): { aberta: boolean; texto: string } {
  const agora = horarios.find((h) => dentroDaFaixa(m, h.dia, h.abre, h.fecha))
  if (agora) return { aberta: true, texto: agora.abre === agora.fecha ? 'Aberto 24 horas' : `Aberto até ${curta(agora.fecha)}` }
  for (let i = 0; i <= 7; i++) {
    const dia = (m.dia + i) % 7
    const prox = horarios.filter((h) => h.dia === dia && (i > 0 || h.abre > m.hora)).sort((a, b) => a.abre.localeCompare(b.abre))[0]
    if (prox) return { aberta: false, texto: `Abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : DIAS[dia]} às ${curta(prox.abre)}` }
  }
  return { aberta: false, texto: 'Fechado' }
}
const curta = (h: string) => (h.endsWith(':00') ? `${Number(h.slice(0, 2))}h` : `${Number(h.slice(0, 2))}h${h.slice(3)}`)
