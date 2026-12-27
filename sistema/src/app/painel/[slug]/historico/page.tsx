import type { Metadata } from 'next'
import { Pagina } from '@/components/painel/campos'
import { comLoja } from '@/lib/banco/conexao'
import { acessoDono } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Histórico' }
export default async function Historico({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDono((await params).slug)
  const linhas = await comLoja(loja.id, (t) => t.q<{ id: number; autor: string; acao: string; detalhe: string; quando: string }>('select id, autor, acao, detalhe, criado_em::text quando from app.historico order by id desc limit 300'))
  return (
    <Pagina titulo="Histórico" descricao="Quem mudou preços, promoções, chave Pix e configurações. Ninguém consegue apagar.">
      <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">
        {linhas.map((l) => <li key={l.id} className="grid gap-x-4 p-3.5 sm:grid-cols-[7.5rem_1fr]"><span className="text-sm text-tinta2">{horario(l.quando, loja.fuso)}</span><span><strong>{l.acao}</strong>{l.detalhe && <span>: {l.detalhe}</span>}<span className="block text-sm text-tinta2">{l.autor}</span></span></li>)}
        {!linhas.length && <li className="p-6 text-tinta2">As mudanças feitas no painel aparecem aqui.</li>}
      </ul>
    </Pagina>
  )
}
const horario = (iso: string, fuso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: fuso })
