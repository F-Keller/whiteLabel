'use client'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { IconeWhatsapp } from '@/components/ui/Icone'
import { CenaAceite, CenaDesconto, CenaEntrega, CenaInicio, CenaMarcas, CenaPedido, CenaPreparo, CenaWhatsapp, TelaCliente } from './cenas'
import { Fone } from './Fone'
import type { Mundo } from './mundo'
import { ETAPAS, MARCAS, medir, mistura, PERSPECTIVA, type Pose, poseAcompanhante, poseFone, trecho, ULTIMA } from './roteiro'

/** Quantas alturas de tela a página rola em cada etapa. */
const PASSO = 1.35
const CENAS = [CenaInicio, CenaPedido, CenaDesconto, CenaWhatsapp, CenaAceite, CenaPreparo, CenaEntrega]
const DONO = { cliente: 'Celular do cliente', loja: 'Celular da loja', entregador: 'Celular do entregador' }
/** Minutos depois das 19h em cada etapa: o relógio do fundo corre entre um e outro. */
const MINUTOS = [0, 2, 4, 5, 6, 12, 41, 41]
const css = (p: Pose) => `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,${p.z.toFixed(2)}px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale3d(${p.s.toFixed(4)},${p.s.toFixed(4)},${p.s.toFixed(4)})`
const MENOS = '(prefers-reduced-motion: reduce)'
const ouvirPreferencia = (f: () => void) => { const m = matchMedia(MENOS); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }
const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export function Jornada({ nome, vendas, exemplo }: { nome: string; vendas?: string; exemplo?: string }) {
  // Lido só depois que a página está pronta: o servidor não sabe a preferência de quem abriu.
  const reduzido = useSyncExternalStore(ouvirPreferencia, () => matchMedia(MENOS).matches, () => false)
  const [ligado, setLigado] = useState(false)
  const parado = reduzido && !ligado
  const [ativa, setAtiva] = useState(0)
  const [feito, setFeito] = useState(0)
  const [marca, setMarca] = useState(0)
  const [escolheu, setEscolheu] = useState(false)
  const trilha = useRef<HTMLDivElement>(null), palco = useRef<HTMLDivElement>(null), fone = useRef<HTMLDivElement>(null), par = useRef<HTMLDivElement>(null)
  const relogio = useRef<HTMLSpanElement>(null), onda = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), caixa = useRef<HTMLDivElement>(null)
  const textos = useRef<(HTMLElement | null)[]>([])
  const cena = useRef({ etapa: 0, n: 0, em: 0, marca: 0, parado: false })

  useEffect(() => { cena.current.marca = marca; cena.current.parado = parado }, [marca, parado])
  const avisar = useCallback((n: number) => {
    const c = cena.current
    c.n = n; c.em = performance.now()
    if (c.etapa === 4) setFeito(n >= 3 ? 1 : 0)
    if (c.etapa === 5) setFeito(n >= 2 ? 2 : 1)
    if (c.etapa === 6) setFeito(n >= 4 ? 4 : n >= 2 ? 3 : 2)
  }, [])

  // Enquanto ninguém escolhe, as marcas se revezam sozinhas.
  useEffect(() => {
    if (ativa !== ULTIMA || escolheu || parado) return
    const t = setInterval(() => setMarca((x) => (x + 1) % MARCAS.length), 3200)
    return () => clearInterval(t)
  }, [ativa, escolheu, parado])

  useEffect(() => {
    const T = trilha.current!, P = palco.current!
    const tirarMedidas = () => medir(P.clientWidth, P.clientHeight, textos.current.map((x) => x?.offsetHeight ?? 220))
    let m = tirarMedidas(), mundo: Mundo | null = null, morto = false, visivel = true, pedido = 0
    let antes = performance.now(), p = -1, ultima = -1, texto = '', tempo = 0, ritmo = 0.016, quadros = 0, aliviado = false
    const mouse = { x: 0, y: 0, ax: 0, ay: 0 }
    const ler = () => limitar(-T.getBoundingClientRect().top / (PASSO * m.A), 0, ULTIMA + 0.6)

    function desenhar(agora: number) {
      pedido = requestAnimationFrame(desenhar)
      const passou = (agora - antes) / 1000, dt = Math.min(0.05, passou), quieto = cena.current.parado
      antes = agora
      // Aparelho lento: primeiro os objetos 3D perdem definição; se não bastar, saem de cena.
      if (mundo) {
        ritmo += (Math.min(0.2, passou) - ritmo) * 0.04
        if (++quadros > 90 && ritmo > 0.034) { quadros = 0; ritmo = 0.016; if (aliviado) { mundo.destruir(); mundo = null } else { mundo.aliviar(); aliviado = true } }
      }
      const alvo = ler()
      p = quieto ? trecho(alvo).ativa : p < 0 || Math.abs(alvo - p) < 0.0005 ? alvo : p + (alvo - p) * (1 - Math.exp(-passou * 10))
      if (!quieto) tempo += dt
      const { i, t, ativa: etapa } = trecho(p), seguinte = Math.min(ULTIMA, i + 1)
      if (etapa !== ultima) { ultima = etapa; cena.current.etapa = etapa; cena.current.n = 0; cena.current.em = agora; setAtiva(etapa) }

      mouse.ax += ((quieto ? 0 : mouse.x) - mouse.ax) * Math.min(1, dt * 5); mouse.ay += ((quieto ? 0 : mouse.y) - mouse.ay) * Math.min(1, dt * 5)
      const f = poseFone(p, m), c = poseAcompanhante(p, m)
      f.ry += mouse.ax * 7; f.rx -= mouse.ay * 5; f.y += Math.sin(tempo * 1.1) * 5
      c.ry += mouse.ax * 6; c.rx -= mouse.ay * 4; c.y += Math.sin(tempo * 1.1 + 1.6) * 6
      fone.current!.style.transform = css(f); fone.current!.style.opacity = '1'
      par.current!.style.transform = css(c); par.current!.style.opacity = c.v > 0.01 ? '1' : '0'

      // A cor da próxima etapa se abre em círculo, de trás do celular.
      base.current!.style.background = ETAPAS[i].fundo
      onda.current!.style.background = ETAPAS[seguinte].fundo
      onda.current!.style.clipPath = `circle(${(t * Math.hypot(m.L, m.A) * 1.02).toFixed(0)}px at ${(m.L / 2 + f.x).toFixed(0)}px ${(m.A / 2 + f.y).toFixed(0)}px)`
      P.dataset.escuro = String(!!ETAPAS[etapa].escuro)

      const hora = `19h${String(Math.round(mistura(MINUTOS[i], MINUTOS[seguinte], t))).padStart(2, '0')}`
      if (hora !== texto) { texto = hora; relogio.current!.textContent = hora }
      relogio.current!.style.opacity = String(seguinte === ULTIMA ? (i === ULTIMA ? 0 : 1 - t) : 1)
      textos.current.forEach((x, k) => {
        if (!x) return
        const v = k === i ? limitar(1 - t * 3, 0, 1) : k === i + 1 ? limitar(t * 3 - 2, 0, 1) : 0
        x.style.opacity = v.toFixed(3); x.style.transform = quieto ? 'none' : `translate3d(0,${((k === i ? -1 : 1) * (1 - v) * 46).toFixed(1)}px,0)`
      })
      mundo?.quadro({ p, m, fone: f, acompanhante: c, etapa, n: cena.current.n, ha: (agora - cena.current.em) / 1000, marca: cena.current.marca, ponteiro: [mouse.ax, -mouse.ay], parado: quieto }, dt)
    }
    const ligar = () => { cancelAnimationFrame(pedido); if (visivel && !document.hidden) { antes = performance.now(); pedido = requestAnimationFrame(desenhar) } }
    const vigia = new IntersectionObserver(([x]) => { visivel = x.isIntersecting; ligar() }, { rootMargin: '10%' })
    const regua = new ResizeObserver(() => { m = tirarMedidas() })
    const mover = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1 } }
    vigia.observe(P); regua.observe(P); textos.current.forEach((x) => x && regua.observe(x))
    addEventListener('pointermove', mover, { passive: true })
    document.addEventListener('visibilitychange', ligar)
    ligar()

    // Os objetos 3D chegam depois que o texto e o celular já estão na tela. Sem placa de vídeo, a página segue sem eles.
    const espera = setTimeout(async () => {
      try {
        const { criarMundo } = await import('./mundo')
        if (morto || !caixa.current) return
        mundo = criarMundo(caixa.current)
        caixa.current.style.opacity = '1'
      } catch { mundo = null }
    }, 120)
    return () => { morto = true; clearTimeout(espera); cancelAnimationFrame(pedido); vigia.disconnect(); regua.disconnect(); removeEventListener('pointermove', mover); document.removeEventListener('visibilitychange', ligar); mundo?.destruir() }
  }, [])

  const irPara = (i: number) => {
    const T = trilha.current!, y = T.getBoundingClientRect().top + scrollY + (i ? i + 0.06 : 0) * PASSO * palco.current!.clientHeight
    scrollTo({ top: y, behavior: parado ? 'auto' : 'smooth' })
  }
  const Cena = CENAS[ativa]
  const claro = !!ETAPAS[ativa].escuro
  const botao = 'inline-flex min-h-13 items-center justify-center gap-2 rounded-loja px-6 py-3 text-lg font-bold transition-transform duration-150 active:scale-[.97]'
  return (
    <MotionConfig reducedMotion={parado ? 'always' : 'never'}>
      <div ref={trilha} className="relative" style={{ height: `${((ULTIMA + 0.6) * PASSO + 1) * 100}svh` }}>
        <div ref={palco} data-escuro="true" className="group sticky top-0 h-svh overflow-clip text-tinta [&_:focus-visible]:outline-current data-[escuro=true]:text-white">
          <div ref={base} className="absolute inset-0" style={{ background: ETAPAS[0].fundo }} />
          <div ref={onda} className="absolute inset-0 [clip-path:circle(0px)]" />
          <span ref={relogio} aria-hidden className="absolute inset-x-0 bottom-[-0.13em] select-none text-center text-[34vw] font-extrabold leading-none tracking-[-0.06em] text-black/[.075] max-lg:bottom-auto max-lg:top-[7svh] max-lg:text-[36vw]">19h00</span>

          <div aria-hidden className="absolute inset-0 z-10" style={{ perspective: PERSPECTIVA }}>
            <Fone ref={par} corpo="#27314f" costas={nome} etiqueta={<Etiqueta>{DONO.cliente}</Etiqueta>}><TelaCliente feito={feito} /></Fone>
            <Fone ref={fone} corpo="#f3f5fb" costas={nome} etiqueta={ativa > 0 && ativa < ULTIMA && <Etiqueta>{DONO[ETAPAS[ativa].dono]}</Etiqueta>}>
              <AnimatePresence initial={false}>
                <motion.div key={ativa} className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: 1, zIndex: 1 }} exit={{ zIndex: 0 }} transition={{ duration: 0.25 }}>
                  {Cena ? <Cena parado={parado} avisar={avisar} /> : <CenaMarcas marca={marca} parado={parado} />}
                </motion.div>
              </AnimatePresence>
            </Fone>
          </div>
          <div ref={caixa} aria-hidden className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-700" />

          <header className="absolute inset-x-0 top-0 z-40 mx-auto flex max-w-[88rem] items-center justify-between px-5 py-3 lg:px-10 lg:py-5">
            <strong className="text-2xl font-extrabold tracking-tight">{nome}</strong>
            <div className="flex items-center gap-2">
              {reduzido && !ligado && <button type="button" onClick={() => setLigado(true)} className="inline-flex min-h-11 items-center rounded-loja bg-white px-3 text-[0.9rem] font-bold text-tinta sm:px-4 sm:text-base">Ligar animações</button>}
              <Link href="/entrar" className="inline-flex min-h-11 items-center rounded-loja border-2 border-current px-4 font-bold">Entrar</Link>
            </div>
          </header>

          {ETAPAS.map((e, i) => {
            const Titulo = i ? 'h2' : 'h1'
            return (
              <section key={e.id} ref={(x) => { textos.current[i] = x }} aria-labelledby={`etapa-${e.id}`} style={{ opacity: i ? 0 : 1 }}
                className={`pointer-events-none absolute z-30 max-lg:inset-x-5 max-lg:bottom-14 lg:inset-y-0 lg:flex lg:w-[38%] lg:max-w-[33rem] lg:flex-col lg:justify-center ${e.lado > 0 ? 'lg:left-[max(2.5rem,calc(50%_-_41.5rem))]' : 'lg:right-[max(2.5rem,calc(50%_-_41.5rem))]'} ${e.escuro ? 'text-white' : 'text-tinta'}`}>
                {e.hora && <p className="mb-2 font-bold lg:mb-4 lg:text-xl"><span className="comanda inline-block bg-white px-3 pb-3 pt-1 text-tinta [--dente:5px]">{e.hora}</span></p>}
                <Titulo id={`etapa-${e.id}`} className={`font-extrabold leading-[1.02] tracking-[-0.035em] ${i ? 'text-[1.7rem] md:text-[2.6rem] lg:text-[clamp(2.4rem,4.3vw,4.1rem)]' : 'text-[2.05rem] md:text-[3.2rem] lg:text-[clamp(2.7rem,4.9vw,4.7rem)]'}`}>{e.titulo}</Titulo>
                <p className="mt-2.5 max-w-[42ch] text-[1.02rem] font-medium leading-snug md:text-xl lg:mt-5 lg:text-[1.3rem] lg:leading-normal">{e.texto}</p>
                {i === 0 && <div inert={ativa !== 0} className="pointer-events-auto mt-4 flex flex-wrap gap-2.5 lg:mt-8 lg:gap-3">
                  {vendas && <a className={`${botao} bg-[#ffd23f] text-tinta`} href={vendas}><IconeWhatsapp />Quero a minha loja</a>}
                  <button type="button" onClick={() => irPara(1)} className={`${botao} ${vendas ? 'border-2 border-white' : 'bg-[#ffd23f] text-tinta'}`}>Ver um pedido acontecer</button>
                  {exemplo && <a className={`${botao} border-2 border-white max-lg:hidden`} href={exemplo}>Abrir a loja de exemplo</a>}
                </div>}
                {i === ULTIMA && <div inert={ativa !== ULTIMA} role="group" aria-label="Trocar a marca no celular" className="pointer-events-auto mt-4 flex gap-1.5 sm:gap-2 lg:mt-8">
                  {MARCAS.map((x, k) => <button key={x.id} type="button" aria-pressed={k === marca} onClick={() => { setEscolheu(true); setMarca(k) }} className={`inline-flex min-h-12 items-center rounded-loja border-2 border-white whitespace-nowrap px-2 text-[0.88rem] font-bold max-sm:flex-1 max-sm:justify-center sm:px-4 lg:px-4 lg:text-base ${k === marca ? 'bg-white text-tinta' : ''}`}>{x.nome}</button>)}
                </div>}
              </section>
            )
          })}

          <nav aria-label="Etapas do pedido" className="absolute inset-x-0 bottom-1.5 z-40 flex justify-center lg:bottom-4">
            {ETAPAS.map((e, i) => <button key={e.id} type="button" onClick={() => irPara(i)} aria-label={e.titulo} aria-current={i === ativa ? 'step' : undefined} className="grid h-11 min-w-8 place-items-center px-1"><i className={`block h-2 rounded-full transition-[width,opacity] duration-300 ${i === ativa ? 'w-8' : 'w-2 opacity-45'} ${claro ? 'bg-white' : 'bg-tinta'}`} /></button>)}
          </nav>
        </div>
      </div>
    </MotionConfig>
  )
}
const Etiqueta = ({ children }: { children: React.ReactNode }) => <span className="block whitespace-nowrap rounded-lg bg-[#16213a] px-3.5 py-2 text-[15px] font-bold text-white shadow-[0_10px_24px_rgba(0,0,0,.3)]">{children}</span>
