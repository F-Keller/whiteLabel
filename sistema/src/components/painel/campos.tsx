'use client'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, useTransition } from 'react'
import { Icone } from '@/components/ui/Icone'
import type { Resposta } from '@/lib/acao'
import { centavos } from '@/lib/dinheiro'

export type Recado = { ok: boolean; texto: string } | null
/** Executa uma ação do servidor e guarda o resultado para mostrar perto do botão. */
export function useAcao() {
  const [indo, iniciar] = useTransition()
  const [recado, setRecado] = useState<Recado>(null)
  useEffect(() => { if (recado?.ok) { const t = setTimeout(() => setRecado(null), 3500); return () => clearTimeout(t) } }, [recado])
  function executar<T>(fn: () => Promise<Resposta<T>>, ok = 'Salvo', depois?: (dados: T) => void) {
    iniciar(async () => {
      const r = await fn().catch((): Resposta<T> => ({ ok: false, erro: 'Sem conexão. Confira a internet e tente de novo.' }))
      setRecado(r.ok ? (ok ? { ok: true, texto: ok } : null) : { ok: false, texto: r.erro })
      if (r.ok) depois?.(r.dados)
    })
  }
  return { indo, recado, executar, setRecado }
}
export function Aviso({ recado }: { recado: Recado }) {
  return (
    <AnimatePresence>
      {recado && <motion.p key={recado.texto} role={recado.ok ? 'status' : 'alert'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`flex items-center gap-2 rounded-loja px-3 py-2 font-semibold ${recado.ok ? 'bg-[var(--via-verde)]' : 'bg-[var(--via-rosa)]'}`}><Icone nome={recado.ok ? 'certo' : 'alerta'} />{recado.texto}</motion.p>}
    </AnimatePresence>
  )
}
/** Barra que fica visível no rodapé enquanto se edita um formulário longo. */
export function BarraSalvar({ indo, recado, children = 'Salvar', extra }: { indo: boolean; recado: Recado; children?: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-linha bg-fundo px-4 py-3 lg:bottom-0 lg:mx-0 lg:px-0">
      <button className="botao-cheio min-w-36" disabled={indo}>{indo ? 'Salvando' : children}</button>{extra}<Aviso recado={recado} />
    </div>
  )
}

export function Pagina({ titulo, descricao, acoes, children, larga }: { titulo: string; descricao?: string; acoes?: React.ReactNode; children: React.ReactNode; larga?: boolean }) {
  return (
    <div className={larga ? 'max-w-6xl' : 'max-w-3xl'}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div><h1 className="text-3xl font-bold tracking-tight">{titulo}</h1>{descricao && <p className="mt-1 max-w-[62ch] text-tinta2">{descricao}</p>}</div>{acoes}</header>
      {children}
    </div>
  )
}
export function Bloco({ titulo, descricao, children }: { titulo?: string; descricao?: string; children: React.ReactNode }) {
  return <section className="mb-4 rounded-loja bg-papel p-4 sm:p-5">{titulo && <h2 className="text-lg font-bold">{titulo}</h2>}{descricao && <p className="mt-0.5 max-w-[62ch] text-tinta2">{descricao}</p>}<div className={titulo ? 'mt-4 space-y-4' : 'space-y-4'}>{children}</div></section>
}
export function Campo({ rotulo, ajuda, children, className }: { rotulo: string; ajuda?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className ?? ''}`}><span className="rotulo">{rotulo}</span>{children}{ajuda && <span className="mt-1 block text-sm text-tinta2">{ajuda}</span>}</label>
}

type Entrada = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>
const mostrar = (v: number | null) => (v == null ? '' : (v / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }))
export function Dinheiro({ valor, aoMudar, className = '', ...p }: Entrada & { valor: number | null; aoMudar: (v: number | null) => void }) {
  const [txt, setTxt] = useState(() => mostrar(valor))
  const ultimo = useRef(valor)
  useEffect(() => { if (valor !== ultimo.current) { ultimo.current = valor; setTxt(mostrar(valor)) } }, [valor])
  return (
    <span className="relative block"><span aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta2">R$</span>
      <input {...p} inputMode="decimal" autoComplete="off" className={`campo pl-11 tabular-nums ${className}`} value={txt}
        onChange={(e) => {
          const v = centavos(e.target.value)
          e.target.setCustomValidity(v == null && e.target.value.trim() ? 'Escreva o valor assim: 28,00' : '')
          setTxt(e.target.value); ultimo.current = v; aoMudar(v)
        }}
        onBlur={() => { const v = centavos(txt); if (v != null) setTxt(mostrar(v)) }} />
    </span>
  )
}
export function Inteiro({ valor, aoMudar, className = '', ...p }: Entrada & { valor: number | null; aoMudar: (v: number | null) => void }) {
  return <input {...p} inputMode="numeric" autoComplete="off" className={`campo tabular-nums ${className}`} value={valor ?? ''} onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 6); aoMudar(d ? Number(d) : null) }} />
}
export function Interruptor({ ligado, aoMudar, rotulo, detalhe, disabled, soIcone }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string; detalhe?: string; disabled?: boolean; soIcone?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} aria-label={soIcone ? rotulo : undefined} disabled={disabled} onClick={() => aoMudar(!ligado)} className={`flex min-h-11 items-center gap-3 text-left disabled:opacity-50 ${soIcone ? '' : 'w-full justify-between'}`}>
      {!soIcone && <span><span className="font-semibold">{rotulo}</span>{detalhe && <span className="block text-sm text-tinta2">{detalhe}</span>}</span>}
      <span aria-hidden className={`flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${ligado ? 'justify-end bg-primaria' : 'bg-[#8b98af]'}`}><motion.span layout transition={{ type: 'spring', stiffness: 700, damping: 35 }} className="size-5 rounded-full bg-white" /></span>
    </button>
  )
}

/** Reduz a foto no aparelho antes de enviar: economiza dados do lojista e tempo. */
export async function reduzir(arquivo: File, max = 1600): Promise<Blob> {
  const img = await createImageBitmap(arquivo, { imageOrientation: 'from-image' }).catch(() => null)
  if (!img) return arquivo
  const f = Math.min(1, max / Math.max(img.width, img.height))
  const tela = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * f), height: Math.round(img.height * f) })
  tela.getContext('2d')!.drawImage(img, 0, 0, tela.width, tela.height)
  return (await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/webp', 0.88))) ?? arquivo
}
export async function enviarFoto(slug: string, arquivo: File): Promise<Resposta<string>> {
  try {
    const r = await fetch(`/api/painel/${slug}/imagem`, { method: 'POST', body: await reduzir(arquivo) })
    return r.headers.get('content-type')?.includes('json') ? await r.json() : { ok: false, erro: 'Não foi possível enviar a foto. Entre de novo e repita.' }
  } catch { return { ok: false, erro: 'Sem conexão. Confira a internet e tente de novo.' } }
}
export function Foto({ slug, valor, aoMudar, rotulo, proporcao = 'aspect-square', className = 'w-36' }: { slug: string; valor: string | null; aoMudar: (id: string | null) => void; rotulo: string; proporcao?: string; className?: string }) {
  const [indo, setIndo] = useState(false)
  const [erro, setErro] = useState('')
  async function enviar(f?: File) {
    if (!f) return
    setIndo(true); setErro('')
    const r = await enviarFoto(slug, f)
    setIndo(false)
    if (r.ok) aoMudar(r.dados)
    else setErro(r.erro)
  }
  return (
    <div className={className}>
      <span className="rotulo">{rotulo}</span>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void enviar(e.dataTransfer.files[0]) }} className={`relative grid ${proporcao} w-full place-items-center overflow-hidden rounded-loja border-2 border-dashed border-linha bg-fundo text-center text-sm font-semibold focus-within:border-primaria`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {valor && <img src={`/img/${valor}?w=480`} alt="" className="absolute inset-0 size-full object-cover" />}
        <span className={valor ? 'absolute bottom-1.5 right-1.5 rounded-[7px] bg-papel px-2.5 py-1.5' : 'px-2'}>{indo ? 'Enviando' : valor ? 'Trocar' : 'Escolher foto'}</span>
        <input type="file" accept="image/*" className="sr-only" aria-label={rotulo} disabled={indo} onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {valor && <button type="button" className="min-h-11 text-sm underline" onClick={() => aoMudar(null)}>Remover foto</button>}
      {erro && <p role="alert" className="mt-1 text-sm font-semibold">{erro}</p>}
    </div>
  )
}
/** Botão que pede confirmação no próprio lugar, sem abrir janela. */
export function Confirmar({ pergunta, sim, acao, children, disabled, className = 'botao-linha' }: { pergunta: string; sim: string; acao: () => void; children: React.ReactNode; disabled?: boolean; className?: string }) {
  const [aberto, setAberto] = useState(false)
  if (!aberto) return <button type="button" className={className} disabled={disabled} onClick={() => setAberto(true)}>{children}</button>
  return <span role="group" aria-label={pergunta} className="flex flex-wrap items-center gap-2 rounded-loja bg-[var(--via-rosa)] p-2 pl-3"><span className="font-semibold">{pergunta}</span><button type="button" autoFocus className="botao-linha" onClick={() => { setAberto(false); acao() }}>{sim}</button><button type="button" className="min-h-11 px-2 underline" onClick={() => setAberto(false)}>Voltar</button></span>
}
export const horaLocal = (iso: string, fuso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: fuso })
export const diaHora = (iso: string, fuso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: fuso })
