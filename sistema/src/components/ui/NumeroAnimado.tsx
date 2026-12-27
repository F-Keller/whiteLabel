'use client'
import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { reais } from '@/lib/dinheiro'

/** O valor desliza até o novo total, para o cliente perceber o que mudou. */
export function Preco({ valor, className }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const antes = useRef(valor)
  const parado = useReducedMotion()
  useEffect(() => {
    const de = antes.current
    antes.current = valor
    if (parado || de === valor) return void (ref.current && (ref.current.textContent = reais(valor)))
    const a = animate(de, valor, { duration: 0.35, ease: 'easeOut', onUpdate: (v) => ref.current && (ref.current.textContent = reais(Math.round(v))) })
    return () => { a.stop(); if (ref.current) ref.current.textContent = reais(valor) }
  }, [valor, parado])
  return <span ref={ref} className={`tabular-nums ${className ?? ''}`} suppressHydrationWarning>{reais(valor)}</span>
}
