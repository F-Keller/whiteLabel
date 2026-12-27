import { pedidoPorToken } from '@/lib/pedidos'

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const r = await pedidoPorToken('token', (await params).token)
  if (!r) return Response.json(null, { status: 404 })
  const { status, prazo, rastreio, motivo, pagoEm, devolvidoEm, eventos } = r.pedido
  return Response.json({ status, prazo, rastreio, motivo, pagoEm, devolvidoEm, eventos: eventos.filter((e) => e.status !== 'problema') }, { headers: { 'Cache-Control': 'no-store' } })
}
