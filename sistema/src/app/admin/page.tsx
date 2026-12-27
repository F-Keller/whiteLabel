import { Lojas } from '@/components/admin/Lojas'
import { listarLojas, resumoAdmin } from '@/lib/admin'
import { linkLoja } from '@/lib/links'

export default async function PaginaLojas() {
  const [lojas, resumo] = await Promise.all([listarLojas(), resumoAdmin()])
  return <Lojas lojas={lojas.map((l) => ({ ...l, link: linkLoja(l.slug) }))} resumo={resumo} />
}
