'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Abas() {
  const c = usePathname()
  return <nav aria-label="Administração" className="flex gap-1">{[['/admin', 'Lojas'], ['/admin/planos', 'Planos'], ['/admin/falhas', 'Falhas']].map(([h, n]) => { const ativo = h === '/admin' ? c === h || c.startsWith('/admin/lojas') || c === '/admin/nova' : c === h; return <Link key={h} href={h} aria-current={ativo ? 'page' : undefined} className={`grid min-h-11 place-items-center rounded-loja px-3 font-semibold ${ativo ? 'bg-suave text-destaque' : ''}`}>{n}</Link> })}</nav>
}
