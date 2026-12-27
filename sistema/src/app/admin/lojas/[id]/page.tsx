import { notFound } from 'next/navigation'
import { DetalheLoja } from '@/components/admin/DetalheLoja'
import { detalheLoja, listarPlanos } from '@/lib/admin'
import { momentoNaLoja, somarDias } from '@/lib/horario'
import { linkLoja } from '@/lib/links'

export default async function PaginaLoja({ params }: { params: Promise<{ id: string }> }) {
  const [d, planos] = await Promise.all([detalheLoja((await params).id), listarPlanos()])
  if (!d) notFound()
  const hoje = momentoNaLoja('America/Sao_Paulo').data
  // Sugere um mês a partir do vencimento atual, ou de hoje se já passou.
  const de = d.loja.venceEm && d.loja.venceEm > hoje ? d.loja.venceEm : hoje
  return <DetalheLoja key={`${d.loja.slug}-${d.loja.venceEm}`} {...d} planos={planos} link={linkLoja(d.loja.slug)} sugestao={somarDias(de, 30)} />
}
