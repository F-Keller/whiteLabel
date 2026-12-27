import type { Metadata } from 'next'
import { Clientes } from '@/components/painel/Clientes'
import { comLoja } from '@/lib/banco/conexao'
import { listarClientes } from '@/lib/painel'
import { acessoDaLoja } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Clientes' }
export default async function PaginaClientes({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ busca?: string }> }) {
  const { loja } = await acessoDaLoja((await params).slug)
  const busca = String((await searchParams).busca ?? '').slice(0, 60)
  return <Clientes clientes={await comLoja(loja.id, (t) => listarClientes(t, busca))} busca={busca} />
}
