'use client'
import { AnimatePresence, motion } from 'motion/react'
import Image, { type StaticImageData } from 'next/image'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Icone } from '@/components/ui/Icone'
import { Preco } from '@/components/ui/NumeroAnimado'
import burger from './img/burger.webp'
import camiseta from './img/camiseta.webp'
import capaLanches from './img/capa-lanches.webp'
import capaVaral from './img/capa-varal.webp'
import duplo from './img/duplo.webp'
import fritas from './img/fritas.webp'
import jaqueta from './img/jaqueta.webp'
import moletom from './img/moletom.webp'
import refri from './img/refri.webp'
import vestido from './img/vestido.webp'

/** Cada cena é uma lista de momentos em milissegundos. O número do momento decide tudo que aparece na tela. */
export function useMomentos(tempos: readonly number[], parado: boolean, avisar?: (n: number) => void) {
  const [n, setN] = useState(parado ? tempos.length : 0)
  const aviso = useRef(avisar)
  aviso.current = avisar
  useEffect(() => {
    const ir = (v: number) => { setN(v); aviso.current?.(v) }
    if (parado) return ir(tempos.length)
    ir(0)
    const espera = tempos.map((ms, i) => setTimeout(() => ir(i + 1), ms))
    return () => espera.forEach(clearTimeout)
  }, [tempos, parado])
  return n
}
type Cena = { parado: boolean; avisar?: (n: number) => void }
const mola = { type: 'spring', stiffness: 320, damping: 26 } as const
const pulo = { type: 'spring', stiffness: 420, damping: 18 } as const

/** Dedo que toca a tela: some quando não tem o que tocar. */
function Dedo({ em, toque }: { em: [number, number] | null; toque?: boolean }) {
  return (
    <motion.span className="absolute left-0 top-0 z-40 -ml-[22px] -mt-[22px] size-11" initial={{ x: 240, y: 640, opacity: 0 }} animate={em ? { x: em[0], y: em[1], opacity: 1 } : { opacity: 0, y: 640 }} transition={{ type: 'spring', stiffness: 130, damping: 20 }}>
      <motion.i className="block size-full rounded-full border-[3px] border-white bg-[#16213a]/55 shadow-[0_6px_16px_rgba(0,0,0,.35)]" animate={{ scale: toque ? 0.68 : 1 }} transition={{ duration: 0.14 }} />
      {toque && <motion.i className="absolute inset-0 rounded-full border-[3px] border-[#16213a]/60" initial={{ scale: 0.6, opacity: 1 }} animate={{ scale: 2.1, opacity: 0 }} transition={{ duration: 0.55 }} />}
    </motion.span>
  )
}
const Hora = ({ h, cor = '#16213a' }: { h: string; cor?: string }) => <span className="absolute left-6 top-2.5 z-30 text-[13px] font-bold" style={{ color: cor }}>{h.replace('h', ':')}</span>
const Foto = ({ src, className }: { src: StaticImageData; className?: string }) => <Image src={src} alt="" unoptimized className={`object-cover ${className ?? ''}`} />

// Lancheria: a mesma vitrine das lojas de verdade --------------------------------------------
const LANCHE = 'absolute inset-0 bg-[#fff6dc] text-[#3b1410] font-[family-name:var(--f-figtree)]'
const TITULO = 'font-[family-name:var(--f-lilita)]'
const ITENS: [StaticImageData, string, string, number][] = [[burger, 'X-Salada', 'Carne de 120 g, queijo, alface e tomate.', 2800], [duplo, 'Zé Duplo', 'Duas carnes, queijo em dobro e bacon.', 3400], [fritas, 'Batata com cheddar', 'Cheddar cremoso e bacon.', 2700], [refri, 'Chá gelado', 'Feito na casa, 500 ml.', 1100]]
function VitrineLanche({ hora }: { hora?: string }) {
  return (
    <div className={LANCHE}>
      {hora && <Hora h={hora} />}
      <Foto src={capaLanches} className="h-[112px] w-full" />
      <div className="relative -mt-7 px-4"><span className={`${TITULO} grid size-[60px] place-items-center rounded-full border-4 border-[#fff6dc] bg-[#c8102e] text-2xl text-[#ffc21a]`}>BZ</span>
        <p className={`${TITULO} mt-1 text-[25px] leading-none`}>Burger do Zé</p><p className="mt-1 text-[13px] opacity-75">Aberto agora. Entrega a partir de R$ 7,00</p></div>
      <p className="mt-3 bg-[#c8102e] py-1.5 text-center text-[13px] font-bold text-white">Sexta tem 10% com o cupom BEMVINDO10</p>
      <ul className="space-y-2.5 px-4 pt-3">{ITENS.map(([img, nome, d, preco]) => <li key={nome} className="flex items-center gap-3 rounded-2xl bg-white p-2.5"><div className="min-w-0 flex-1"><p className={`${TITULO} text-[17px] leading-tight`}>{nome}</p><p className="mt-0.5 text-[12px] leading-snug opacity-70">{d}</p><p className="mt-1 text-[14px] font-bold"><Preco valor={preco} /></p></div><Foto src={img} className="size-[74px] shrink-0 rounded-xl" /></li>)}</ul>
    </div>
  )
}
export function CenaInicio({ parado }: Cena) {
  return <motion.div className="absolute inset-0" animate={parado ? undefined : { y: [0, 0, -96, -96, 0] }} transition={{ duration: 9, times: [0, 0.2, 0.45, 0.75, 1], repeat: Infinity, ease: 'easeInOut' }} style={{ height: 720 }}><VitrineLanche hora="19h00" /></motion.div>
}

const PEDIDO = [900, 1200, 2100, 3000, 3900, 4250] as const
export function CenaPedido({ parado, avisar }: Cena) {
  const n = useMomentos(PEDIDO, parado, avisar)
  const total = 2800 + (n >= 3 ? 500 : 0) + (n >= 4 ? 300 : 0)
  const aberta = n >= 2 && n < 6
  const dedo: [number, number] | null = parado || n >= 6 ? null : n < 2 ? [150, 268] : n === 2 ? [246, 416] : n === 3 ? [246, 464] : [190, 562]
  return (
    <div className="absolute inset-0">
      <VitrineLanche hora="19h02" />
      <motion.span className="absolute inset-0 z-10 bg-black/45" initial={false} animate={{ opacity: aberta ? 1 : 0 }} />
      <motion.div className="absolute inset-x-0 bottom-0 z-20 h-[548px] overflow-hidden rounded-t-[26px] bg-[#fff6dc] text-[#3b1410] font-[family-name:var(--f-figtree)]" initial={{ y: 560 }} animate={{ y: aberta ? 0 : 560 }} transition={mola}>
        <Foto src={burger} className="h-[222px] w-full" />
        <div className="px-4 pt-3"><p className={`${TITULO} text-[27px] leading-none`}>X-Salada</p><p className="mt-1.5 text-[13px] leading-snug opacity-75">Pão brioche, carne, queijo, alface e tomate.</p>
          <p className="mb-1.5 mt-3 text-[15px] font-bold">Turbine seu lanche</p>
          <ul className="overflow-hidden rounded-2xl bg-white">{([['Bacon', 'R$ 5,00', 3], ['Ovo', 'R$ 3,00', 4], ['Queijo extra', 'R$ 4,00', 99]] as const).map(([a, v, q]) => <li key={a} className="flex h-12 items-center gap-2 border-b border-black/10 px-3 text-[15px] last:border-0"><span className="flex-1">{a}</span><span className="text-[13px] opacity-60">+ {v}</span><motion.span className="grid size-8 place-items-center rounded-full font-bold text-white" animate={{ backgroundColor: n >= q ? '#1c8a4d' : '#c8102e', scale: n === q ? [1, 1.4, 1] : 1 }} transition={{ duration: 0.35 }}>{n >= q ? <Icone nome="certo" tam={18} /> : <Icone nome="mais" tam={18} />}</motion.span></li>)}</ul></div>
        <p className="absolute inset-x-4 bottom-4 flex h-12 items-center justify-between rounded-2xl bg-[#c8102e] px-4 text-[15px] font-bold text-white"><span>Adicionar</span><Preco valor={total} /></p>
      </motion.div>
      <motion.p className="absolute inset-x-3 bottom-4 z-20 flex h-[54px] items-center gap-3 rounded-2xl bg-[#c8102e] px-4 text-white shadow-xl font-[family-name:var(--f-figtree)]" initial={{ y: 90 }} animate={{ y: n >= 6 ? 0 : 90 }} transition={pulo}><Icone nome="sacola" /><span className="flex-1 text-[14px] font-bold leading-tight">Ver sacola<br /><small className="font-normal">1 item</small></span><b><Preco valor={3600} /></b></motion.p>
      <Dedo em={dedo} toque={n === 1 || n === 3 || n === 4 || n === 5} />
    </div>
  )
}

const DESCONTO = [600, 1000, 1080, 1160, 1240, 1320, 1400, 1480, 1560, 1640, 1720, 2200, 2500, 3500, 3700] as const
const CUPOM = 'BEMVINDO10'
export function CenaDesconto({ parado, avisar }: Cena) {
  const n = useMomentos(DESCONTO, parado, avisar)
  const letras = CUPOM.slice(0, Math.max(0, n - 1))
  const aplicado = n >= 13, pix = n >= 15
  const linha = 'flex justify-between py-1 text-[14px]'
  return (
    <div className={LANCHE}>
      <Hora h="19h04" />
      <div className="px-4 pt-12"><p className={`${TITULO} text-[27px]`}>Sacola</p>
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-white p-2.5"><Foto src={burger} className="size-[62px] rounded-xl" /><p className="flex-1 text-[15px] font-bold leading-tight">X-Salada<br /><small className="text-[12px] font-normal opacity-70">+ Bacon + Ovo</small></p><b className="text-[14px]">R$ 36,00</b></div>
        <div className="mt-3 h-[52px]"><AnimatePresence mode="popLayout" initial={false}>
          {aplicado
            ? <motion.p key="ok" initial={{ scale: 1.5, rotate: -7, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={pulo} className="flex h-[52px] items-center gap-2 rounded-2xl bg-[#c8102e] px-3.5 text-[14px] font-bold text-white"><Icone nome="cupom" />{CUPOM} aplicado</motion.p>
            : <motion.div key="campo" exit={{ opacity: 0 }} className="flex gap-2"><span className={`flex h-[52px] flex-1 items-center rounded-2xl border-2 bg-white px-3 text-[15px] ${n ? 'border-[#c8102e]' : 'border-black/15'}`}>{letras ? <b>{letras}</b> : <span className="opacity-50">Cupom</span>}{n >= 1 && <i className="ml-0.5 h-5 w-0.5 bg-[#c8102e]" />}</span><span className="grid h-[52px] place-items-center rounded-2xl border-2 border-[#c8102e] px-3 text-[14px] font-bold text-[#c8102e]">Aplicar</span></motion.div>}
        </AnimatePresence></div>
        <div className="mt-3 border-y border-dashed border-black/25 py-2"><p className={linha}><span>Produtos</span><span>R$ 36,00</span></p>
          <motion.p className={`${linha} overflow-hidden font-bold text-[#c8102e]`} initial={false} animate={{ height: aplicado ? 29 : 0, opacity: aplicado ? 1 : 0, paddingTop: aplicado ? 4 : 0, paddingBottom: aplicado ? 4 : 0 }}><span>Cupom</span><span>-R$ 3,60</span></motion.p>
          <p className={linha}><span>Entrega no Centro</span><span>R$ 7,00</span></p></div>
        <p className="flex items-center justify-between py-2.5 text-[21px] font-extrabold"><span>Total</span><motion.span animate={{ scale: n === 13 ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.4 }}><Preco valor={aplicado ? 3940 : 4300} /></motion.span></p>
        <p className="mb-2 text-[15px] font-bold">Pagar na entrega</p>
        <ul className="space-y-2">{['Dinheiro', 'Cartão de débito', 'Pix direto para a loja'].map((x, i) => { const s = i === 0 && pix; return <li key={x} className={`flex h-11 items-center gap-2.5 rounded-2xl border-2 bg-white px-3 text-[14px] ${s ? 'border-[#c8102e] font-bold' : 'border-transparent'}`}><i className={`size-[18px] rounded-full border-2 ${s ? 'border-[6px] border-[#c8102e]' : 'border-black/30'}`} />{x}</li> })}</ul>
      </div>
      <Dedo em={parado || n >= 15 ? null : n < 11 ? [90, 214] : n < 13 ? [236, 214] : [70, 440]} toque={n === 1 || n === 12 || n === 14} />
    </div>
  )
}

const ZAP = [700, 1700, 1850, 2700, 3300] as const
const Mensagem = () => <><b>Pedido #JJV5 - Burger do Zé</b><br /><br />1x X-Salada - R$ 36,00<br />&nbsp;&nbsp;+ Bacon<br />&nbsp;&nbsp;+ Ovo<br /><br />Cupom BEMVINDO10: -R$ 3,60<br />Entrega: R$ 7,00<br /><b>Total: R$ 39,40</b><br /><br />Pagamento: Dinheiro<br />Rua Brasil, 100 - Centro</>
export function CenaWhatsapp({ parado, avisar }: Cena) {
  const n = useMomentos(ZAP, parado, avisar)
  return (
    <div className="absolute inset-0 bg-[#efe7dd] text-[#16213a] font-[family-name:var(--f-figtree)]">
      <Hora h="19h05" cor="#fff" />
      <div className="flex h-[92px] items-end gap-2.5 bg-[#0b7a5c] px-4 pb-2.5 text-white"><Icone nome="voltar" /><span className={`${TITULO} grid size-9 place-items-center rounded-full bg-[#c8102e] text-[15px] text-[#ffc21a]`}>BZ</span><p className="text-[16px] font-bold leading-tight">Burger do Zé<br /><small className="text-[12px] font-normal opacity-85">online</small></p></div>
      <motion.div className="absolute bottom-[84px] right-3 w-[236px] origin-bottom-right rounded-2xl rounded-tr-sm bg-[#d6f8c6] px-3 py-2.5 text-[13.5px] leading-[1.38] shadow-md" initial={{ scale: 0.3, opacity: 0, y: 90 }} animate={n >= 3 ? { scale: 1, opacity: 1, y: 0 } : { scale: 0.3, opacity: 0, y: 90 }} transition={pulo}>
        <Mensagem />
        <p className="mt-1 flex items-center justify-end gap-1 text-[11px]"><span className="opacity-60">19:05</span><motion.span className="flex" animate={{ color: n >= 5 ? '#1590e0' : '#8b978d' }}><Icone nome="certo" tam={14} />{n >= 4 && <span className="-ml-2"><Icone nome="certo" tam={14} /></span>}</motion.span></p>
      </motion.div>
      <div className="absolute inset-x-2.5 bottom-4 flex items-end gap-2">
        <motion.div className="flex-1 overflow-hidden rounded-[24px] bg-white px-4 text-[13.5px] leading-[1.38]" initial={{ height: 46 }} animate={{ height: n >= 1 && n < 3 ? 300 : 46 }} transition={mola}><div className="py-3">{n >= 1 && n < 3 ? <Mensagem /> : <span className="text-[15px] opacity-45">Mensagem</span>}</div></motion.div>
        <motion.span className="grid size-[46px] shrink-0 place-items-center rounded-full bg-[#12a66a] text-white" animate={{ scale: n === 2 ? [1, 0.8, 1.15, 1] : 1 }}><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20.5 21.5 12 3 3.500 3 10l12 2-12 2Z" /></svg></motion.span>
      </div>
      <Dedo em={parado || n >= 3 ? null : [250, 562]} toque={n === 2} />
    </div>
  )
}

// Painel da loja ---------------------------------------------------------------------------
const PAINEL = 'absolute inset-0 bg-[#edf1f7] text-[#16213a] font-[family-name:var(--f-schibsted)]'
type Situacao = 'novo' | 'aceito' | 'preparando'
const VIA: Record<Situacao, [string, string, string]> = { novo: ['#ffe27a', 'Aceitar', 'agora'], aceito: ['#c9dcff', 'Preparando', 'há 1 min'], preparando: ['#bfe8cd', 'Saiu para entrega', 'há 9 min'] }
function TelaPainel({ hora, situacao, chegou, extra, apertou }: { hora: string; situacao: Situacao; chegou: boolean; extra?: ReactNode; apertou?: boolean }) {
  const [via, botao, tempo] = VIA[situacao]
  const aba = !chegou ? -1 : situacao === 'novo' ? 0 : 1
  return (
    <div className={PAINEL}>
      <Hora h={hora} />
      <div className="px-3.5 pt-12"><p className="text-[27px] font-extrabold tracking-tight">Pedidos</p>
        <ul className="mt-2 grid grid-cols-3 rounded-xl bg-white p-1 text-center text-[13px] font-semibold">{['Novos', 'Preparo', 'Saída'].map((x, i) => <li key={x} className="relative py-2.5">{(aba === i || (aba < 0 && i === 0)) && <motion.i layoutId="aba" className="absolute inset-0 rounded-lg bg-[#dfe8ff]" transition={mola} />}<span className="relative">{x}{aba === i && ' 1'}</span></li>)}</ul>
        {!chegou && <p className="mt-3 rounded-xl border-2 border-dashed border-[#c3cddd] px-4 py-6 text-center text-[14px] text-[#526079]">Esperando o próximo pedido</p>}
        <motion.div className="comanda mt-3 bg-white pb-6 text-[14px]" initial={{ y: -420, rotate: -9 }} animate={chegou ? { y: 0, rotate: 0 } : { y: -420, rotate: -9 }} transition={{ type: 'spring', stiffness: 260, damping: 17 }}>
          <motion.p className="flex items-center justify-between px-3.5 py-2.5" animate={{ backgroundColor: via }}><b className="text-[23px] tracking-tight">JJV5</b><span className="text-[13px]">{tempo}</span></motion.p>
          <div className="px-3.5 pt-2.5"><p className="font-bold">Marina</p><p className="text-[13px] text-[#526079]">Rua Brasil, 100 - Centro</p><p className="mt-2"><b>1x</b> X-Salada</p><p className="pl-5 text-[13px] text-[#526079]">+ Bacon, + Ovo</p>
            <p className="mt-2 flex justify-between border-t border-dashed border-[#c3cddd] py-2"><span>Dinheiro</span><b>R$ 39,40</b></p>
            <motion.p className="mt-1 grid h-12 place-items-center rounded-xl bg-[#1f3fbf] text-[16px] font-bold text-white" animate={{ scale: apertou ? 0.93 : 1 }} transition={{ duration: 0.12 }}><AnimatePresence mode="popLayout" initial={false}><motion.span key={botao} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }}>{botao}</motion.span></AnimatePresence></motion.p>
            {extra}</div>
        </motion.div>
      </div>
    </div>
  )
}
const ACEITE = [900, 2500, 2700] as const
export function CenaAceite({ parado, avisar }: Cena) {
  const n = useMomentos(ACEITE, parado, avisar)
  return <><TelaPainel hora="19h06" chegou={n >= 1} situacao={n >= 3 ? 'aceito' : 'novo'} apertou={n === 2} /><Dedo em={parado || n < 1 || n >= 3 ? null : [142, 362]} toque={n === 2} /></>
}
const PREPARO = [1000, 1200, 3600, 3800] as const
export function CenaPreparo({ parado, avisar }: Cena) {
  const n = useMomentos(PREPARO, parado, avisar)
  return (
    <>
      <TelaPainel hora="19h12" chegou situacao={n >= 2 ? 'preparando' : 'aceito'} apertou={n === 1} extra={<motion.p className="mt-2.5 flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-[14px] font-bold" animate={{ backgroundColor: n >= 4 ? '#bfe8cd' : '#ffffff', borderColor: n >= 4 ? '#1c8a4d' : '#d3dbe8' }}><Icone nome={n >= 4 ? 'certo' : 'link'} tam={18} />{n >= 4 ? 'Link do entregador copiado' : 'Link do entregador'}</motion.p>} />
      <Dedo em={parado || n >= 4 ? null : n < 2 ? [142, 362] : [142, 420]} toque={n === 1 || n === 3} />
    </>
  )
}
const ENTREGA = [1200, 1400, 4600, 4800] as const
export function CenaEntrega({ parado, avisar }: Cena) {
  const n = useMomentos(ENTREGA, parado, avisar)
  const fim = n >= 4
  return (
    <div className={PAINEL}>
      <Hora h="19h41" />
      <div className="px-3.5 pt-12">
        <div className="comanda bg-white px-4 pb-7 pt-3.5"><p className="text-[13px] text-[#526079]">Entrega de Burger do Zé</p><p className="text-[32px] font-extrabold leading-none tracking-tight">JJV5</p><p className="mt-3 text-[16px] font-bold">Marina</p><p className="text-[14px] leading-snug">Rua Brasil, 100 - Centro<br />Canoas/RS</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[14px] font-bold">{([['mapa', 'Mapa'], ['telefone', 'Ligar']] as const).map(([i, t]) => <span key={t} className="flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-[#d3dbe8]"><Icone nome={i} tam={18} />{t}</span>)}</div></div>
        <div className="mt-3 rounded-xl bg-[#ffe27a] px-4 py-3"><p className="text-[13px]">Receber do cliente</p><p className="text-[29px] font-extrabold leading-tight tracking-tight">R$ 39,40</p><p className="text-[14px]">Dinheiro</p></div>
      </div>
      <motion.p className="absolute inset-x-3.5 bottom-5 grid h-14 place-items-center rounded-xl text-[17px] font-bold text-white" animate={{ scale: n === 1 || n === 3 ? 0.93 : 1, backgroundColor: fim ? '#1c8a4d' : '#1f3fbf' }} transition={{ duration: 0.14 }}><AnimatePresence mode="popLayout" initial={false}><motion.span key={fim ? 2 : n >= 2 ? 1 : 0} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} className="flex items-center gap-2">{fim ? <><Icone nome="certo" />Entregue às 19:41</> : n >= 2 ? 'Entregue' : 'Saiu para entrega'}</motion.span></AnimatePresence></motion.p>
      <Dedo em={parado || fim ? null : [150, 556]} toque={n === 1 || n === 3} />
    </div>
  )
}

/** O que o cliente vê enquanto a loja trabalha. */
const LINHA = ['Pedido recebido', 'Pedido aceito', 'Em preparo', 'Saiu para entrega', 'Pedido entregue']
export function TelaCliente({ feito }: { feito: number }) {
  return (
    <div className={LANCHE}>
      <div className="px-4 pt-12"><p className="text-[13px] font-semibold opacity-75">Burger do Zé</p>
        <div className="comanda mt-2 bg-white px-4 pb-8 pt-4"><p className="text-[13px] opacity-70">Pedido</p><p className={`${TITULO} text-[42px] leading-none`}>JJV5</p>
          <div className="relative mt-3 h-9"><AnimatePresence mode="popLayout" initial={false}><motion.p key={feito} className="absolute left-0 rounded-full bg-[#c8102e] px-3.5 py-1.5 text-[14px] font-bold text-white" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, y: -14 }} transition={pulo}>{LINHA[feito]}</motion.p></AnimatePresence></div>
          <ol className="relative mt-5 space-y-[22px]"><i className="absolute bottom-3 left-[11px] top-3 w-0.5 bg-black/12" /><motion.i className="absolute left-[11px] top-3 w-0.5 bg-[#c8102e]" initial={false} animate={{ height: feito * 48 }} />
            {LINHA.map((x, i) => <li key={x} className="relative flex h-[26px] items-center gap-3 text-[15px]"><motion.span className="grid size-6 shrink-0 place-items-center rounded-full border-2 text-white" animate={{ backgroundColor: i <= feito ? '#c8102e' : '#ffffff', borderColor: i <= feito ? '#c8102e' : '#d9cfb4', scale: i === feito ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.4 }}>{i <= feito && <Icone nome="certo" tam={14} />}</motion.span><span className={i <= feito ? 'font-bold' : 'opacity-55'}>{x}</span></li>)}</ol></div>
        <p className="mt-4 text-center text-[13px] opacity-70">Esta página se atualiza sozinha.</p></div>
    </div>
  )
}

// A mesma vitrine, com três marcas --------------------------------------------------------------
function VitrineRestaurante() {
  const pratos: [string, string, string][] = [['Costela no bafo', 'Oito horas de forno, com mandioca.', '69'], ['Moqueca de peixe', 'Leite de coco, dendê e pirão.', '74'], ['Risoto de cogumelos', 'Parmesão e tomilho.', '58'], ['Prato do dia', 'O que estiver saindo do fogão.', '32'], ['Pudim de leite', 'Sem furinhos.', '16']]
  return (
    <div className="absolute inset-0 bg-[#f4f7f2] text-[#1d2f26] font-[family-name:var(--f-karla)]">
      <div className="h-[176px] bg-[#24573f] px-5 pt-14 text-[#f4f7f2]"><p className="font-[family-name:var(--f-youngserif)] text-[34px] leading-[1.05]">Cozinha da Vila</p><p className="mt-2 text-[14px] opacity-85">Comida de panela, sem pressa.</p></div>
      <p className="px-5 pb-1 pt-5 font-[family-name:var(--f-youngserif)] text-[22px]">Pratos</p>
      <ul className="px-5">{pratos.map(([a, d, p]) => <li key={a} className="border-b border-[#24573f]/20 py-3"><p className="flex items-baseline gap-2 text-[16px] font-bold"><span>{a}</span><i className="flex-1 border-b-2 border-dotted border-[#24573f]/35" /><span>R$ {p}</span></p><p className="text-[13px] opacity-70">{d}</p></li>)}</ul>
    </div>
  )
}
function VitrineModa() {
  const pecas: [StaticImageData, string, string][] = [[camiseta, 'Camiseta Onda', 'R$ 79,00'], [vestido, 'Vestido Feira', 'R$ 189,00'], [jaqueta, 'Jaqueta Mata', 'R$ 259,00'], [moletom, 'Moletom Bloco', 'R$ 169,00']]
  return (
    <div className="absolute inset-0 bg-white text-[#16213a] font-[family-name:var(--f-familjen)]">
      <Foto src={capaVaral} className="h-[138px] w-full" />
      <div className="flex items-center gap-3 px-4 pt-3"><span className="grid size-12 place-items-center bg-[#27408b] text-xl font-bold text-white">V</span><p className="text-[27px] font-bold leading-none tracking-tight">Varal<br /><small className="text-[13px] font-normal tracking-normal opacity-70">Roupa boa de usar de novo</small></p></div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-3.5 px-4 pt-4">{pecas.map(([img, a, p]) => <li key={a}><Foto src={img} className="h-[136px] w-full" /><p className="mt-1.5 text-[14px] font-bold leading-tight">{a}</p><p className="text-[14px]">{p}</p></li>)}</ul>
    </div>
  )
}
export function CenaMarcas({ marca, parado }: { marca: number; parado: boolean }) {
  const Tela = [VitrineLanche, VitrineRestaurante, VitrineModa][marca]
  return <AnimatePresence initial={false} mode="sync"><motion.div key={marca} className="absolute inset-0" initial={parado ? false : { x: '100%' }} animate={{ x: 0 }} exit={parado ? undefined : { x: '-35%', opacity: 0.6 }} transition={mola}><Tela /></motion.div></AnimatePresence>
}
