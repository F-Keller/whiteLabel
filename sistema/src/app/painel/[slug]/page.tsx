import type { Metadata } from 'next'
import { Pedidos } from '@/components/painel/Pedidos'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDaLoja } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Pedidos' }

export default async function PaginaPedidos({ params }: { params: Promise<{ slug: string }> }) {
  const { loja, papel } = await acessoDaLoja((await params).slug)
  const falta: { texto: string; href: string }[] = []
  if (papel === 'dono' && !loja.demonstracao) {
    const [r] = await comLoja(loja.id, (t) => t.q(`select whatsapp <> '' whatsapp, jsonb_array_length(horarios) > 0 horarios, not entrega_ativa or exists (select 1 from app.areas where ativa) areas,
      exists (select 1 from app.produtos where ativo) produtos, coalesce(empresa->>'razao', '') <> '' empresa from app.lojas`))
    const base = `/painel/${loja.slug}`
    if (!r.whatsapp) falta.push({ texto: 'Cadastrar o WhatsApp', href: `${base}/empresa` })
    if (!r.produtos) falta.push({ texto: 'Colocar o primeiro produto', href: `${base}/catalogo` })
    if (!r.areas) falta.push({ texto: 'Definir onde a loja entrega', href: `${base}/entrega` })
    if (!r.horarios) falta.push({ texto: 'Definir os horários', href: `${base}/funcionamento` })
    if (!r.empresa && r.whatsapp) falta.push({ texto: 'Informar os dados da empresa', href: `${base}/empresa` })
  }
  return <Pedidos falta={falta} />
}
