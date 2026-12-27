'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Icone } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import type { LojaAdmin } from '@/lib/admin'
import { MODELOS } from '@/lib/modelos'
import { semAcento } from '@/lib/texto'

export const SELO: Record<LojaAdmin['situacao'] | 'demo', [string, string]> = { em_dia: ['Em dia', 'verde'], teste: ['Em teste', 'azul'], atrasada: ['Atrasada', 'amarela'], suspensa: ['Suspensa', 'rosa'], demo: ['Demonstração', 'cinza'] }
export const Selo = ({ l }: { l: Pick<LojaAdmin, 'situacao' | 'demonstracao'> }) => { const [n, v] = SELO[l.demonstracao && l.situacao !== 'suspensa' ? 'demo' : l.situacao]; return <span className="whitespace-nowrap rounded-[6px] px-2 py-1 text-sm font-semibold" style={{ background: `var(--via-${v})` }}>{n}</span> }
export const dia = (d: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '')

export function Lojas({ lojas, resumo }: { lojas: (LojaAdmin & { link: string })[]; resumo: { recebido: number; erros: number } }) {
  const [busca, setBusca] = useState('')
  const clientes = lojas.filter((l) => !l.demonstracao)
  const atrasadas = clientes.filter((l) => l.situacao === 'atrasada')
  const visiveis = lojas.filter((l) => semAcento(`${l.nome} ${l.slug}`).includes(semAcento(busca)))
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight">Lojas</h1><p className="mt-1 text-tinta2">{clientes.length} {clientes.length === 1 ? 'cliente' : 'clientes'}. {reais(resumo.recebido)} em mensalidades neste mês.</p></div><Link href="/admin/nova" className="botao-cheio"><Icone nome="mais" />Nova loja</Link></div>
      {atrasadas.length > 0 && <p className="mb-3 rounded-loja bg-[var(--via-amarela)] px-4 py-3"><strong>Mensalidade atrasada:</strong> {atrasadas.map((l) => l.nome).join(', ')}.</p>}
      {resumo.erros > 0 && <p className="mb-3 rounded-loja bg-[var(--via-rosa)] px-4 py-3">{resumo.erros} {resumo.erros === 1 ? 'falha registrada' : 'falhas registradas'} nos últimos 7 dias. <Link href="/admin/falhas" className="font-semibold underline">Ver falhas</Link></p>}
      {lojas.length > 6 && <input type="search" className="campo mb-3 max-w-sm" placeholder="Buscar loja" aria-label="Buscar loja" value={busca} onChange={(e) => setBusca(e.target.value)} />}
      <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">
        {visiveis.map((l) => (
          <li key={l.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 p-4 md:grid-cols-[1fr_9rem_8rem_auto]">
            <div className="min-w-0"><Link href={`/admin/lojas/${l.id}`} className="text-lg font-semibold underline-offset-4 hover:underline">{l.nome}</Link><p className="truncate text-sm text-tinta2">{l.link.replace(/^https?:\/\//, '')}</p></div>
            <div className="text-right md:text-left"><Selo l={l} />{!l.demonstracao && (l.venceEm || l.testeAte) && <p className="mt-1 text-sm text-tinta2">até {dia(l.venceEm ?? l.testeAte)}</p>}</div>
            <p className="text-sm">{MODELOS[l.segmento].nome}<span className="block text-tinta2">{l.pedidos30} {l.pedidos30 === 1 ? 'pedido' : 'pedidos'} em 30 dias</span></p>
            <div className="flex justify-end gap-2"><a className="botao-linha" href={l.link} target="_blank" rel="noreferrer">Ver loja</a><Link className="botao-linha" href={`/painel/${l.slug}`}>Painel</Link></div>
          </li>
        ))}
        {!visiveis.length && <li className="p-6 text-tinta2">{lojas.length ? 'Nenhuma loja com esse nome.' : 'Crie a primeira loja para começar.'}</li>}
      </ul>
    </>
  )
}
