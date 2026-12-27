import type { Metadata } from 'next'
import { z } from 'zod'
import { Relatorios } from '@/components/painel/Relatorios'
import { comLoja } from '@/lib/banco/conexao'
import { momentoNaLoja, somarDias } from '@/lib/horario'
import { relatorio, resumirAnterior } from '@/lib/relatorio'
import { acessoDono } from '@/lib/sessao'

export const metadata: Metadata = { title: 'Relatórios' }
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86400_000) + 1

export default async function PaginaRelatorios({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }) {
  const { loja } = await acessoDono((await params).slug)
  const hoje = momentoNaLoja(loja.fuso).data
  const q = z.object({ de: z.iso.date(), ate: z.iso.date() }).safeParse(await searchParams)
  let { de, ate } = q.success && q.data.de <= q.data.ate ? q.data : { de: somarDias(hoje, -29), ate: hoje }
  if (dias(de, ate) > 366) de = somarDias(ate, -365)
  const [atual, antes] = await comLoja(loja.id, async (t) => [await relatorio(t, loja.fuso, de, ate), await resumirAnterior(t, loja.fuso, de, ate)] as const)
  return <Relatorios key={`${de}${ate}`} r={atual} antes={antes} de={de} ate={ate} presets={[['Hoje', hoje], ['7 dias', somarDias(hoje, -6)], ['30 dias', somarDias(hoje, -29)], ['90 dias', somarDias(hoje, -89)]].map(([nome, d]) => ({ nome, de: d, ate: hoje }))} ficticio={loja.demonstracao} slug={loja.slug} />
}
