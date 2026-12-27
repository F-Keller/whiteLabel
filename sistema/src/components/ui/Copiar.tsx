'use client'
import { useState } from 'react'
import { Icone } from './Icone'

export function Copiar({ texto, children, className = 'botao-linha' }: { texto: string; children: React.ReactNode; className?: string }) {
  const [ok, setOk] = useState(false)
  async function copiar() {
    try { await navigator.clipboard.writeText(texto) } catch {
      // Navegadores dentro de aplicativos, como o do Instagram, podem bloquear a cópia direta.
      const a = Object.assign(document.createElement('textarea'), { value: texto })
      document.body.append(a); a.select(); document.execCommand('copy'); a.remove()
    }
    setOk(true); setTimeout(() => setOk(false), 2200)
  }
  return <button type="button" onClick={copiar} className={className}><Icone nome={ok ? 'certo' : 'copiar'} /><span aria-live="polite">{ok ? 'Copiado' : children}</span></button>
}
