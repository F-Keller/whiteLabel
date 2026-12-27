'use client'
import { useState } from 'react'

export type Coluna = { rotulo: string; detalhe: string; valor: number; extra?: string }
/** Marcas redondas no eixo: 0, 500, 1.000. No máximo quatro linhas. */
export function marcas(max: number, inteiro = false): number[] {
  if (max <= 0) return [0, 1]
  const bruto = max / 4
  const p = 10 ** Math.floor(Math.log10(bruto))
  const passo = Math.max(inteiro ? 1 : 0, [1, 2, 2.5, 5, 10].map((x) => x * p).filter((x) => !inteiro || Number.isInteger(x)).find((x) => x >= bruto) ?? 10 * p)
  return Array.from({ length: Math.ceil(max / passo) + 1 }, (_, i) => i * passo)
}
export function Colunas({ dados, formatar, eixo, nome, inteiro }: { dados: Coluna[]; formatar: (v: number) => string; eixo: (v: number) => string; nome: string; inteiro?: boolean }) {
  const [ativa, setAtiva] = useState<number | null>(null)
  const ticks = marcas(Math.max(...dados.map((d) => d.valor), 0), inteiro)
  const topo = ticks.at(-1)!
  const cadaRotulo = Math.max(1, Math.ceil(dados.length / 7))
  const a = ativa == null ? null : dados[ativa]
  function tecla(e: React.KeyboardEvent) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (passo) { e.preventDefault(); setAtiva((i) => Math.min(dados.length - 1, Math.max(0, (i ?? (passo > 0 ? -1 : dados.length)) + passo))) }
    if (e.key === 'Escape') setAtiva(null)
  }
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-2">
      <div aria-hidden className="relative h-52 min-w-10 text-right text-sm text-tinta2">{ticks.map((t) => <span key={t} className="absolute right-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${(t / topo) * 100}%` }}>{eixo(t)}</span>)}<span className="invisible">{eixo(topo)}</span></div>
      <div className="relative h-52 rounded-[3px]" tabIndex={0} role="group" aria-label={`${nome}. Use as setas para percorrer.`} onKeyDown={tecla} onPointerLeave={() => setAtiva(null)} onBlur={() => setAtiva(null)}>
        {ticks.map((t) => <span key={t} aria-hidden className={`absolute inset-x-0 border-t ${t ? 'border-linha/70' : 'border-tinta2/60'}`} style={{ bottom: `${(t / topo) * 100}%` }} />)}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {dados.map((d, i) => <span key={i} onPointerMove={() => setAtiva(i)} onPointerDown={() => setAtiva(i)} className="flex h-full min-w-0 flex-1 items-end justify-center"><span className={`w-full max-w-6 rounded-t-[4px] transition-[height,opacity] duration-300 ${ativa != null && ativa !== i ? 'opacity-45' : ''}`} style={{ height: `${(d.valor / topo) * 100}%`, minHeight: d.valor > 0 ? 2 : 0, background: 'var(--primaria)' }} /></span>)}
        </div>
        {a && <div role="status" className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-loja bg-tinta px-3 py-2 text-sm text-white" style={{ left: `clamp(4.5rem, ${((ativa! + 0.5) / dados.length) * 100}%, calc(100% - 4.5rem))` }}><strong className="block text-base">{formatar(a.valor)}</strong>{a.detalhe}{a.extra && <span className="block">{a.extra}</span>}</div>}
      </div>
      <span />
      <div aria-hidden className="mt-1.5 flex gap-[2px] text-sm text-tinta2">{dados.map((d, i) => <span key={i} className="relative h-5 min-w-0 flex-1">{i % cadaRotulo === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.rotulo}</span>}</span>)}</div>
    </div>
  )
}
