'use server'
import { revalidatePath } from 'next/cache'
import { Aviso, responder } from '@/lib/acao'
import { avisarProblema, mudarStatus, pedidoPorToken } from '@/lib/pedidos'

export const atualizarEntrega = async (token: string, acao: 'saiu' | 'concluido' | 'problema', extra: { motivo?: string; recebeu?: boolean }) => responder(async () => {
  // O link só alcança o pedido dele. A lista de ações permitidas é conferida de novo em podeMudar.
  const r = await pedidoPorToken('entregador_token', String(token))
  if (!r) throw new Aviso('Este link não funciona mais. Peça outro à loja.')
  if (acao === 'problema') await avisarProblema(r.lojaId, r.pedido.id, String(extra.motivo ?? ''))
  else {
    const m = await mudarStatus(r.lojaId, r.pedido.id, { para: acao, recebeu: acao === 'concluido' && extra.recebeu === true }, 'entregador', 'Entregador')
    if (!m.ok) throw new Aviso(m.erro!)
  }
  revalidatePath(`/entrega/${token}`)
})
