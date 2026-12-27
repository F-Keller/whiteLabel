'use client'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useRef } from 'react'
import { Icone } from './Icone'

type Props = { aberta: boolean; aoFechar: () => void; titulo: string; children: React.ReactNode; larga?: boolean; semTitulo?: boolean }

/** Painel que sobe no celular e abre no centro do computador. Usa <dialog>, que já prende o foco e fecha com Esc. */
export function Folha({ aberta, ...p }: Props) {
  return <AnimatePresence>{aberta && <Conteudo {...p} />}</AnimatePresence>
}

function Conteudo({ aoFechar, titulo, children, larga, semTitulo }: Omit<Props, 'aberta'>) {
  const ref = useRef<HTMLDialogElement>(null)
  const arraste = useDragControls()
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
    const raiz = document.documentElement
    raiz.style.overflow = 'hidden'
    return () => void (raiz.style.overflow = '')
  }, [])
  return (
    <dialog ref={ref} aria-label={titulo} onCancel={(e) => { e.preventDefault(); aoFechar() }} onClose={aoFechar}
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none items-end justify-center overflow-hidden bg-transparent p-0 text-tinta backdrop:bg-transparent md:items-center md:p-6">
      <motion.div aria-hidden className="absolute inset-0 bg-black/55" onClick={aoFechar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.div
        className={`relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[max(var(--cantos),14px)] bg-fundo md:max-h-[88dvh] md:rounded-b-[max(var(--cantos),14px)] ${larga ? 'md:max-w-3xl' : 'md:max-w-lg'}`}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '105%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }}
        drag="y" dragListener={false} dragControls={arraste} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && aoFechar()}>
        <div onPointerDown={(e) => arraste.start(e)} className={`z-20 flex shrink-0 touch-none items-center gap-3 px-4 ${semTitulo ? 'pointer-events-none absolute inset-x-0 top-0 justify-end pt-3' : 'border-b border-linha py-2.5'}`}>
          {!semTitulo && <h2 className="flex-1 font-titulo text-xl">{titulo}</h2>}
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="pointer-events-auto grid size-11 place-items-center rounded-full bg-papel text-tinta shadow-sm"><Icone nome="fechar" /></button>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
