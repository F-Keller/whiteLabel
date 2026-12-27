import { z } from 'zod'
import { comLoja } from '@/lib/banco/conexao'
import { exportarPedidos } from '@/lib/relatorio'
import { acessoDono } from '@/lib/sessao'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const q = z.object({ de: z.iso.date(), ate: z.iso.date() }).safeParse(Object.fromEntries(new URL(req.url).searchParams))
  if (!q.success) return new Response('Período inválido.', { status: 400 })
  const csv = await comLoja(loja.id, (t) => exportarPedidos(t, loja.fuso, q.data.de, q.data.ate))
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="pedidos-${loja.slug}-${q.data.de}-a-${q.data.ate}.csv"`, 'Cache-Control': 'no-store' } })
}
