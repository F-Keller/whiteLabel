import { somarDias } from './horario'

export type SituacaoLoja = 'teste' | 'em_dia' | 'atrasada' | 'suspensa'
type Datas = { suspensa: boolean; demonstracao: boolean; testeAte: string | null; venceEm: string | null; tolerancia: number }

/** Avaliada na leitura: não depende de tarefa agendada para suspender ou reativar. */
export function situacaoDaLoja(l: Datas, hoje: string): SituacaoLoja {
  if (l.suspensa) return 'suspensa'
  if (l.demonstracao) return 'em_dia'
  const limite = [l.testeAte, l.venceEm].filter((d): d is string => !!d).sort().at(-1)
  if (!limite) return 'em_dia'
  if (hoje <= limite) return l.venceEm && hoje <= l.venceEm ? 'em_dia' : 'teste'
  return hoje <= somarDias(limite, l.tolerancia) ? 'atrasada' : 'suspensa'
}
