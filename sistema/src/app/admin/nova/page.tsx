import { NovaLoja } from '@/components/admin/NovaLoja'
import { listarPlanos } from '@/lib/admin'
import { linkLoja } from '@/lib/links'

export default async function PaginaNova() {
  return <NovaLoja planos={(await listarPlanos()).filter((p) => p.ativo)} modeloLink={linkLoja('LINK').replace(/^https?:\/\//, '')} />
}
