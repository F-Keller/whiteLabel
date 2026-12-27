import type { Segmento, TipoPedido } from './tipos'

export type Status = 'recebido' | 'aceito' | 'preparando' | 'pronto' | 'saiu' | 'enviado' | 'concluido' | 'recusado' | 'cancelado' | 'expirado'
export type Autor = 'loja' | 'entregador'

export const ENCERRADOS: Status[] = ['concluido', 'recusado', 'cancelado', 'expirado']
export const encerrado = (s: Status) => ENCERRADOS.includes(s)
/** Encerrados sem venda: o estoque volta e o cupom não conta como usado. */
export const SEM_VENDA: Status[] = ['recusado', 'cancelado', 'expirado']

const CAMINHO: Record<TipoPedido, Status[]> = {
  entrega: ['recebido', 'aceito', 'preparando', 'saiu', 'concluido'],
  retirada: ['recebido', 'aceito', 'preparando', 'pronto', 'concluido'],
  envio: ['recebido', 'aceito', 'preparando', 'enviado', 'concluido'],
}
export const caminho = (t: TipoPedido) => CAMINHO[t]
export function proximo(t: TipoPedido, s: Status): Status | null {
  const i = CAMINHO[t].indexOf(s)
  return i < 0 ? null : (CAMINHO[t][i + 1] ?? null)
}
export function anterior(t: TipoPedido, s: Status): Status | null {
  const i = CAMINHO[t].indexOf(s)
  return i <= 0 ? null : CAMINHO[t][i - 1]
}
export function podeMudar(t: TipoPedido, de: Status, para: Status, autor: Autor): boolean {
  if (encerrado(de)) return autor === 'loja' && de === 'concluido' && para === anterior(t, de)
  if (autor === 'entregador') return t === 'entrega' && ((para === 'saiu' && (de === 'aceito' || de === 'preparando')) || (para === 'concluido' && de === 'saiu'))
  if (para === 'recusado') return de === 'recebido'
  if (para === 'cancelado') return de !== 'recebido'
  if (para === 'expirado') return false
  const [i, j] = [CAMINHO[t].indexOf(de), CAMINHO[t].indexOf(para)]
  // Avança quantos passos quiser, mas só depois de aceitar; volta um por vez.
  return j >= 0 && (j === i - 1 || (j > i && (de !== 'recebido' || para === 'aceito')))
}

export const BOTAO: Record<Status, string> = {
  recebido: 'Voltar para recebido', aceito: 'Aceitar', preparando: 'Preparando', pronto: 'Pronto para retirada', saiu: 'Saiu para entrega',
  enviado: 'Enviado', concluido: 'Entregue', recusado: 'Recusar', cancelado: 'Cancelar', expirado: 'Expirado',
}
export const botao = (s: Status, t: TipoPedido) => (s === 'concluido' && t === 'retirada' ? 'Retirado' : BOTAO[s])
export function rotulo(s: Status, t: TipoPedido, seg: Segmento) {
  return {
    recebido: 'Pedido recebido', aceito: 'Pedido aceito', preparando: seg === 'moda' ? 'Separando seu pedido' : 'Em preparo',
    pronto: 'Pronto para retirada', saiu: 'Saiu para entrega', enviado: 'Pedido enviado',
    concluido: t === 'retirada' ? 'Pedido retirado' : 'Pedido entregue', recusado: 'Pedido recusado pela loja',
    cancelado: 'Pedido cancelado', expirado: 'Pedido expirado sem resposta da loja',
  }[s]
}
