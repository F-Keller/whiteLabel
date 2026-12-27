import type { Metadata } from 'next'
import { Regras } from '@/components/painel/Regras'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDono } from '@/lib/sessao'
import { SEM_VENDA } from '@/lib/status'
import { lerTudo, publica } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Promoções e cupons' }
export default async function PaginaRegras({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const [d, usos] = await comLoja(loja.id, async (t) => [await lerTudo(t), await t.q<{ id: string; n: number }>('select cupom_id id, count(*)::int n from app.pedidos where cupom_id is not null and status <> all ($1::text[]) group by 1', [SEM_VENDA])] as const)
  return <Regras dados={{ ...d, loja: publica(d.loja) }} usos={Object.fromEntries(usos.map((u) => [u.id, u.n]))} />
}
