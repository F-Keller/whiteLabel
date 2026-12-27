import { Planos } from '@/components/admin/Planos'
import { listarPlanos } from '@/lib/admin'

export default async function PaginaPlanos() { return <Planos planos={await listarPlanos()} /> }
