import { variaveisDoTema } from '@/lib/cores'
import { FONTES } from '@/lib/modelos'
import type { Tema } from '@/lib/tipos'

export function Tematico({ tema, children }: { tema: Tema; children: React.ReactNode }) {
  const f = FONTES[tema.fonte] ?? FONTES.limpa
  const vars = { ...variaveisDoTema(tema), '--fonte-titulo': f.titulo, '--fonte-texto': f.texto } as React.CSSProperties
  return <div style={vars} className="min-h-dvh bg-fundo font-texto text-tinta">{children}</div>
}
