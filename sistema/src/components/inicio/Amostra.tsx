'use client'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

type Loja = { slug: string; nome: string; tipo: string; cor: string }
/** A loja de verdade, aberta dentro do celular. Trocar de marca é o que o sistema faz, então é isso que a página mostra. */
export function Amostra({ lojas }: { lojas: Loja[] }) {
  const [n, setN] = useState(0)
  const [pronta, setPronta] = useState(false)
  const parado = useReducedMotion()
  const l = lojas[n]
  return (
    <div className="mx-auto w-full max-w-[22rem]">
      {lojas.length > 1 && <div role="group" aria-label="Escolha a loja de exemplo" className="mb-5 flex justify-center gap-2">{lojas.map((x, i) => <button key={x.slug} type="button" aria-pressed={i === n} onClick={() => { if (i !== n) { setPronta(false); setN(i) } }} className={`flex min-h-11 items-center gap-2 rounded-loja border-2 bg-papel px-4 font-semibold ${i === n ? 'border-tinta' : 'border-transparent'}`}><span aria-hidden className="size-4 rounded-full" style={{ background: x.cor }} />{x.tipo}</button>)}</div>}
      <div className="relative rounded-[2.6rem] bg-tinta p-2.5 transition-shadow duration-500" style={{ boxShadow: `0 40px 80px -30px ${l.cor}` }}>
        <div className="relative aspect-[375/720] overflow-hidden rounded-[2.05rem] bg-papel">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.iframe key={l.slug} src={`/${l.slug}`} title={`Loja de exemplo ${l.nome}`} loading="lazy" onLoad={(e) => { setPronta(true); try { e.currentTarget.contentDocument!.documentElement.style.scrollbarWidth = 'none' } catch { /* com domínio próprio, a loja está em outro endereço */ } }} className="absolute left-0 top-0 h-[125%] w-[125%] origin-top-left border-0"
              initial={parado ? false : { x: '100%' }} animate={{ x: 0 }} exit={parado ? undefined : { x: '-100%' }} transition={{ type: 'spring', stiffness: 260, damping: 32 }} style={{ scale: 0.8 }} />
          </AnimatePresence>
          {!pronta && <p className="absolute inset-x-0 top-1/2 text-center text-tinta2">Abrindo {l.nome}</p>}
        </div>
      </div>
      <p className="mt-4 text-center text-tinta2">Pode mexer: é uma loja funcionando.</p>
    </div>
  )
}
