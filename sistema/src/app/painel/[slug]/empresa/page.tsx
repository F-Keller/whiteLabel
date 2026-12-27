import type { Metadata } from 'next'
import { Empresa } from '@/components/painel/Empresa'
import { comLoja } from '@/lib/banco/conexao'
import { POLITICA_PRIVACIDADE, POLITICA_TROCAS } from '@/lib/modelos'
import { acessoDono } from '@/lib/sessao'
import { mostrarTelefone } from '@/lib/texto'
import { lerTudo } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Contato e empresa' }
export default async function PaginaEmpresa({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const { loja: l } = await comLoja(loja.id, lerTudo)
  const e = l.empresa
  return <Empresa slug={l.slug} padrao={{ trocas: POLITICA_TROCAS, privacidade: POLITICA_PRIVACIDADE }} inicial={{ whatsapp: l.whatsapp && mostrarTelefone(l.whatsapp), telefone: l.telefone && mostrarTelefone(l.telefone), email: l.email,
    empresa: { razao: e.razao ?? '', cnpj: e.cnpj ?? '', endereco: e.endereco ?? '', cidade: e.cidade ?? '', uf: e.uf ?? '' }, politicas: { trocas: l.politicas.trocas ?? '', privacidade: l.politicas.privacidade ?? '' } }} />
}
