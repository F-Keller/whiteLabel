import { Tematico } from '@/components/vitrine/Tematico'
import type { LojaPublica } from '@/lib/tipos'

export function Indisponivel({ loja }: { loja: LojaPublica }) {
  return (
    <Tematico tema={loja.tema}>
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-3 p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {loja.logo && <img src={`/img/${loja.logo}?w=200`} alt="" className="mx-auto size-24 rounded-loja" />}
        <h1 className="font-titulo text-3xl">{loja.nome}</h1>
        <p className="text-lg">Esta loja está temporariamente indisponível. Tente de novo mais tarde.</p>
      </main>
    </Tematico>
  )
}
