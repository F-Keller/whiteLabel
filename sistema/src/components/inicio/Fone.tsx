import type { ReactNode, Ref } from 'react'
import { ALTURA, LARGURA } from './roteiro'

const FATIAS = 11
const ESPESSURA = 24
/** Aparelho em 3D de verdade: frente, costas e uma pilha de fatias que forma a lateral. */
export function Fone({ ref, corpo, etiqueta, costas, children }: { ref: Ref<HTMLDivElement>; corpo: string; etiqueta: ReactNode; costas: string; children: ReactNode }) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 opacity-0 [transform-style:preserve-3d] will-change-transform" style={{ width: LARGURA, height: ALTURA, marginLeft: -LARGURA / 2, marginTop: -ALTURA / 2 }}>
      {Array.from({ length: FATIAS }, (_, i) => <span key={i} className="absolute inset-0 rounded-[50px]" style={{ transform: `translateZ(${-ESPESSURA / 2 + (i * ESPESSURA) / (FATIAS - 1)}px)`, background: i === 0 || i === FATIAS - 1 ? corpo : `color-mix(in srgb, ${corpo} ${i % 2 ? 78 : 86}%, black)` }} />)}
      <div className="absolute inset-0 rounded-[50px] [backface-visibility:hidden]" style={{ transform: `translateZ(${ESPESSURA / 2 + 0.6}px)`, background: `linear-gradient(150deg, color-mix(in srgb, ${corpo} 70%, white), ${corpo} 30%)` }}>
        <div className="absolute inset-[4px] rounded-[46px] bg-[#0a0f1e]" />
        <div className="absolute inset-[10px] overflow-hidden rounded-[40px] bg-white text-left">{children}<span className="absolute left-1/2 top-2 z-50 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-[#0a0f1e]" /></div>
        <span className="brilho absolute inset-[10px] rounded-[40px]" />
      </div>
      <div className="absolute inset-0 grid place-items-center rounded-[50px] [backface-visibility:hidden]" style={{ transform: `rotateY(180deg) translateZ(${ESPESSURA / 2 + 0.6}px)`, background: `linear-gradient(140deg, color-mix(in srgb, ${corpo} 72%, white), ${corpo} 45%, color-mix(in srgb, ${corpo} 80%, black))` }}>
        <span className="absolute left-6 top-6 grid grid-cols-1 gap-2 rounded-[26px] bg-black/20 p-2.5">{[0, 1].map((i) => <i key={i} className="block size-[46px] rounded-full border-[5px] border-black/35 bg-[radial-gradient(circle_at_35%_30%,#8fa4d6,#0b1024_55%)]" />)}</span>
        <strong className="font-[family-name:var(--f-schibsted)] text-5xl font-extrabold tracking-tight text-black/25">{costas}</strong>
      </div>
      <div className="absolute -top-7 left-1/2 [transform-style:preserve-3d]" style={{ transform: `translateX(-50%) translateZ(${ESPESSURA / 2 + 22}px) rotate(-2.5deg)` }}>{etiqueta}</div>
    </div>
  )
}
