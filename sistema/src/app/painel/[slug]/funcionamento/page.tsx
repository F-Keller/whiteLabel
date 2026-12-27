import type { Metadata } from 'next'
import { FormFuncionamento, FormPagamento } from '@/components/painel/Funcionamento'
import { Pagina } from '@/components/painel/campos'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDono } from '@/lib/sessao'
import { lerTudo } from '@/lib/vitrine'

export const metadata: Metadata = { title: 'Horários e pagamento' }
export default async function PaginaFuncionamento({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const { loja: l } = await comLoja(loja.id, lerTudo)
  return (
    <Pagina titulo="Horários e pagamento">
      <FormFuncionamento slug={l.slug} inicial={{ horarios: l.horarios, aceitaForaHorario: l.aceitaForaHorario, expiraHoras: l.expiraHoras, entregaAtiva: l.entregaAtiva, retiradaAtiva: l.retiradaAtiva }} />
      <FormPagamento slug={l.slug} inicial={{ pagamentos: l.pagamentos, pix: l.pix }} />
    </Pagina>
  )
}
