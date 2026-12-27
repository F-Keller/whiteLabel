import { comLoja } from '@/lib/banco/conexao'
import { listarPedidos } from '@/lib/pedidos'
import { acessoDaLoja } from '@/lib/sessao'

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDaLoja((await params).slug)
  const [pedidos, [{ pausada }]] = await Promise.all([listarPedidos(loja.id, { abertos: true }), comLoja(loja.id, (t) => t.q<{ pausada: boolean }>('select pausada from app.lojas'))])
  return Response.json({ pedidos, pausada }, { headers: { 'Cache-Control': 'no-store' } })
}
