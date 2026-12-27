'use client'
import { animate, AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Folha } from '@/components/ui/Folha'
import { Icone, IconeWhatsapp } from '@/components/ui/Icone'
import { Preco } from '@/components/ui/NumeroAnimado'
import { reais } from '@/lib/dinheiro'
import { DIAS } from '@/lib/horario'
import { caminhoLoja } from '@/lib/links'
import { VOCABULARIO } from '@/lib/modelos'
import { mostrarTelefone, semAcento } from '@/lib/texto'
import type { DadosVitrine, Endereco, Produto } from '@/lib/tipos'
import { linkWhatsapp } from '@/lib/whatsapp'
import { Checkout } from './Checkout'
import { CampoCupom, Incentivo, ItensDaSacola, Resumo } from './ConteudoSacola'
import { type ItemSacola, useSacola } from './estado'
import { FolhaProduto } from './FolhaProduto'
import { Cartao, foto } from './Produtos'

type Props = { dados: DadosVitrine; conta: { nome: string; telefone: string; enderecos: Endereco[] } | null; previa?: boolean }

export function Vitrine({ dados, conta, previa }: Props) {
  const { loja, categorias, produtos, regras, areas } = dados
  const voc = VOCABULARIO[loja.segmento]
  const sacola = useSacola(dados)
  const [aberto, setAberto] = useState<Produto | null>(null)
  const [checkout, setCheckout] = useState<number | null>(null)
  const [info, setInfo] = useState(false)
  const [busca, setBusca] = useState('')
  const termo = semAcento(useDeferredValue(busca))
  const [ativa, setAtiva] = useState(categorias[0]?.id)
  const nav = useRef<HTMLDivElement>(null)
  const alvoSacola = useRef<HTMLElement>(null)
  const lateral = useRef<HTMLElement>(null)

  const achados = useMemo(() => (termo ? produtos.filter((p) => semAcento(`${p.nome} ${p.descricao}`).includes(termo)) : produtos), [produtos, termo])
  const destaques = produtos.filter((p) => p.destaque && !p.esgotado)
  const taxas = areas.map((a) => a.taxa).filter((t): t is number => t != null)
  const minimo = areas.length ? Math.min(...areas.map((a) => a.minimo)) : 0

  // Acompanha a rolagem para marcar a categoria visível.
  useEffect(() => {
    if (termo) return
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAtiva(e.target.id.slice(4))), { rootMargin: '-140px 0px -65% 0px' })
    document.querySelectorAll('[id^="cat-"]').forEach((s) => o.observe(s))
    return () => o.disconnect()
  }, [termo, categorias])
  useEffect(() => {
    const b = nav.current?.querySelector<HTMLElement>(`[data-cat="${ativa}"]`)
    if (b && nav.current) nav.current.scrollTo({ left: b.offsetLeft - 24, behavior: 'smooth' })
  }, [ativa])

  function voar(p: Produto, origem: DOMRect | null) {
    const alvo = (lateral.current?.offsetParent ? lateral.current : alvoSacola.current)?.getBoundingClientRect()
    if (!p.imagem || !origem || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = 72
    const el = Object.assign(document.createElement('img'), { src: foto(p.imagem, 200), alt: '' })
    const [x0, y0] = [origem.left + origem.width / 2 - t / 2, origem.top + origem.height / 2 - t / 2]
    const [x1, y1] = alvo ? [alvo.left + Math.min(36, alvo.width / 2) - t / 2, alvo.top + 26 - t / 2] : [innerWidth / 2 - t / 2, innerHeight - 70]
    Object.assign(el.style, { position: 'fixed', left: '0', top: '0', width: `${t}px`, height: `${t}px`, objectFit: 'cover', borderRadius: '50%', zIndex: '60', pointerEvents: 'none' })
    document.body.append(el)
    void animate(el, { x: [x0, x1], y: [y0, Math.min(y0, y1) - 50, y1], scale: [1.5, 1, 0.3], opacity: [1, 1, 0.5] }, { duration: 0.6, ease: 'easeInOut' }).then(() => el.remove())
  }
  function adicionar(i: Omit<ItemSacola, 'uid'>, origem: DOMRect | null) {
    const p = aberto!
    setAberto(null)
    sacola.adicionar(i)
    voar(p, origem)
  }
  const lista = (ps: Produto[]) => (
    <div className={loja.tema.cartao === 'grade' ? 'grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4' : loja.tema.cartao === 'cardapio' ? 'divide-y divide-linha' : 'grid gap-3 xl:grid-cols-2'}>
      {ps.map((p) => <Cartao key={p.id} p={p} estilo={loja.tema.cartao} regras={regras} momento={sacola.momento} abrir={setAberto} />)}
    </div>
  )

  return (
    <MotionConfig reducedMotion="user">
      <a href="#catalogo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-loja focus:bg-papel focus:p-3">Ir para o {voc.catalogo.toLowerCase()}</a>
      <header>
        <div className={`relative overflow-hidden bg-primaria ${loja.capa ? 'h-44 sm:h-60 lg:h-76' : 'h-28 sm:h-36'}`}>
          {loja.capa && (
            // eslint-disable-next-line @next/next/no-img-element
            <motion.img src={`/img/${loja.capa}`} alt="" fetchPriority="high" className="size-full object-cover" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }} />
          )}
          <a href={caminhoLoja(loja.slug, '/conta')} aria-label="Minha conta" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-papel text-tinta"><Icone nome="usuario" /></a>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex gap-4">
            {loja.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <motion.img src={foto(loja.logo, 200)} alt="" initial={{ scale: 0.6, y: 12 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.15 }} className="relative z-10 -mt-9 size-22 shrink-0 rounded-[max(var(--cantos),10px)] border-4 border-fundo bg-papel object-contain sm:size-28" />
            )}
            <div className="min-w-0 pt-3">
              <h1 className="font-titulo text-[clamp(1.9rem,6vw,3.1rem)] leading-none">{loja.nome}</h1>
              {loja.descricao && <p className="mt-1.5 text-tinta2">{loja.descricao}</p>}
            </div>
          </div>
          <button type="button" onClick={() => setInfo(true)} className="flex flex-wrap items-center gap-x-5 gap-y-1 text-left text-[.95rem] lg:pb-2" suppressHydrationWarning>
            <span className="flex items-center gap-2 font-semibold"><span className={`size-2.5 rounded-full ${sacola.situacao.aberta && !loja.pausada ? 'bg-emerald-600' : 'bg-amber-600'}`} />{loja.pausada ? 'Pedidos pausados' : sacola.situacao.texto}</span>
            {loja.entregaAtiva && taxas.length > 0 && <span className="text-tinta2">{Math.min(...taxas) === 0 ? 'Entrega grátis' : `Entrega a partir de ${reais(Math.min(...taxas))}`}</span>}
            {minimo > 0 && <span className="text-tinta2">Mínimo {reais(minimo)}</span>}
            <span className="font-semibold underline underline-offset-4">Horários e contato</span>
          </button>
        </div>
      </header>

      {loja.textos.aviso && <p className="mt-5 bg-primaria px-4 py-2.5 text-center font-semibold text-sobre">{loja.textos.aviso}</p>}
      {!sacola.podePedir && <p className="mx-auto mt-4 max-w-6xl px-4 sm:px-6"><span className="flex gap-2.5 rounded-loja bg-suave px-4 py-3"><Icone nome="relogio" /><span suppressHydrationWarning>{loja.pausada ? 'A loja pausou os pedidos por alguns instantes. Monte a sacola e volte em breve.' : `${sacola.situacao.texto}. Você pode montar a sacola e finalizar quando a loja abrir.`}</span></span></p>}

      <nav aria-label="Categorias" className={`sticky top-0 z-30 border-b border-linha bg-fundo ${loja.textos.aviso ? '' : 'mt-5'}`}>
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 pt-3 sm:px-6 md:flex-row md:items-center md:gap-6">
          <label className="relative block md:order-2 md:w-72"><span className="sr-only">{voc.buscar}</span>
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-tinta2"><Icone nome="busca" /></span>
            <input type="search" className="campo py-2 pl-10" placeholder={voc.buscar} value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          <div ref={nav} className="sem-barra relative -mx-4 flex flex-1 gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
            {categorias.map((c) => (
              <a key={c.id} data-cat={c.id} href={`#cat-${c.id}`} onClick={() => setBusca('')} aria-current={ativa === c.id && !termo ? 'true' : undefined} className={`relative shrink-0 px-3 py-3 font-semibold ${ativa === c.id && !termo ? 'text-destaque' : 'text-tinta2'}`}>
                {c.nome}{ativa === c.id && !termo && <motion.span layoutId="categoria" className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-destaque" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              </a>
            ))}
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl gap-10 px-4 pb-36 pt-6 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_350px] lg:pb-16">
        <main id="catalogo" className="min-w-0 space-y-10">
          {!termo && loja.banners.length > 0 && (
            <div className="sem-barra relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {loja.banners.map((b) => <img key={b} src={`/img/${b}`} alt="" loading="lazy" className="aspect-[5/2] w-[92%] shrink-0 snap-center rounded-loja object-cover sm:w-full" />)}
            </div>
          )}
          {!termo && destaques.length > 1 && (
            <section aria-labelledby="t-destaques">
              <h2 id="t-destaques" className="mb-3 font-titulo text-2xl">Destaques</h2>
              <div className="sem-barra relative -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:px-0">
                {destaques.map((p, n) => <div key={p.id} className="w-[62%] max-w-64 shrink-0 snap-start sm:w-56"><Cartao p={p} estilo="grade" regras={regras} momento={sacola.momento} abrir={setAberto} prioridade={n < 2} /></div>)}
              </div>
            </section>
          )}
          {categorias.map((c) => {
            const ps = achados.filter((p) => p.categoriaId === c.id)
            return ps.length > 0 && <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-32 md:scroll-mt-20"><h2 className="mb-3 font-titulo text-2xl">{c.nome}</h2>{lista(ps)}</section>
          })}
          {termo && !achados.length && <div className="py-16 text-center"><p className="text-lg font-semibold">Nada encontrado para "{busca}"</p><button type="button" className="mt-3 font-semibold underline" onClick={() => setBusca('')}>Ver tudo</button></div>}
          {!produtos.length && <p className="py-16 text-center text-lg">A loja ainda está montando o {voc.catalogo.toLowerCase()}. Volte em breve.</p>}
        </main>

        <aside ref={lateral} aria-label="Sacola" className="hidden lg:block">
          <div className="sticky top-22 flex max-h-[calc(100dvh-7rem)] flex-col rounded-loja bg-papel">
            <h2 className="border-b border-linha px-5 py-4 font-titulo text-xl">Sacola</h2>
            <div className="min-h-0 flex-1 overflow-y-auto px-5"><ItensDaSacola sacola={sacola} loja={loja} /></div>
            {sacola.linhas.length > 0 && <div className="space-y-4 border-t border-linha p-5"><Incentivo sacola={sacola} /><CampoCupom sacola={sacola} slug={loja.slug} /><Resumo sacola={sacola} /><button type="button" className="botao-cheio min-h-12 w-full" disabled={previa || !sacola.podePedir} onClick={() => setCheckout(1)}>{sacola.podePedir ? 'Fazer pedido' : 'Pedidos fechados no momento'}</button></div>}
          </div>
        </aside>
      </div>

      <footer className="border-t border-linha bg-papel px-4 pb-32 pt-8 lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 text-sm text-tinta2 sm:px-2">
          <p className="font-semibold text-tinta">{loja.empresa.razao || loja.nome}</p>
          {loja.empresa.cnpj && <p>CNPJ {loja.empresa.cnpj}</p>}
          {loja.empresa.endereco && <p>{[loja.empresa.endereco, loja.empresa.cidade, loja.empresa.uf].filter(Boolean).join(', ')}</p>}
          <p>{[loja.whatsapp && mostrarTelefone(loja.whatsapp), loja.email].filter(Boolean).join(' | ')}</p>
          <p className="mt-2 flex gap-5"><a className="underline" href={caminhoLoja(loja.slug, '/politicas')}>Trocas e privacidade</a><a className="underline" href={caminhoLoja(loja.slug, '/conta')}>Minha conta</a></p>
        </div>
      </footer>

      <AnimatePresence>
        {sacola.quantidade > 0 && (
          <motion.div initial={{ y: 110 }} animate={{ y: 0 }} exit={{ y: 110 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:hidden">
            <button ref={alvoSacola as React.RefObject<HTMLButtonElement>} type="button" onClick={() => setCheckout(0)} className="flex min-h-15 w-full items-center gap-3 rounded-[max(var(--cantos),12px)] bg-primaria px-4 text-sobre shadow-[0_6px_24px_-6px_rgb(0_0_0/.45)] active:scale-[.985]">
              <motion.span key={sacola.quantidade} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14, delay: 0.1 }} className="relative"><Icone nome="sacola" tam={26} /></motion.span>
              <span className="flex-1 text-left font-semibold">Ver sacola<span className="block text-sm font-normal">{sacola.quantidade} {voc.item[sacola.quantidade === 1 ? 0 : 1]}</span></span>
              <Preco valor={sacola.calculo.total} className="text-lg font-semibold" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Folha aberta={!!aberto} aoFechar={() => setAberto(null)} titulo={aberto?.nome ?? ''} larga semTitulo>{aberto && <FolhaProduto key={aberto.id} p={aberto} segmento={loja.segmento} regras={regras} sacola={sacola} aoAdicionar={adicionar} />}</Folha>
      {!previa && <Checkout aberto={checkout !== null} etapaInicial={checkout ?? 0} aoFechar={() => setCheckout(null)} sacola={sacola} loja={loja} conta={conta} />}
      <Folha aberta={info} aoFechar={() => setInfo(false)} titulo="Horários e contato">
        <div className="space-y-6 overflow-y-auto p-5">
          <table className="w-full"><tbody>{DIAS.map((d, n) => { const h = loja.horarios.filter((x) => x.dia === n).sort((a, b) => a.abre.localeCompare(b.abre)); return <tr key={d} className={n === sacola.momento.dia ? 'font-semibold' : 'text-tinta2'}><th scope="row" className="py-1.5 text-left font-[inherit] first-letter:uppercase">{d}</th><td className="text-right tabular-nums">{h.length ? h.map((x) => `${x.abre} às ${x.fecha}`).join(' e ') : 'Fechado'}</td></tr> })}</tbody></table>
          {areas.length > 0 && loja.entregaAtiva && <div><h3 className="mb-1 font-semibold">Entrega</h3><ul>{areas.map((a) => <li key={a.id} className="flex justify-between gap-4 border-b border-dashed border-linha py-2"><span>{a.nome}<span className="block text-sm text-tinta2">{a.prazo}</span></span><span className="text-right tabular-nums">{a.taxa == null ? 'A combinar' : a.taxa === 0 ? 'Grátis' : reais(a.taxa)}{a.minimo > 0 && <span className="block text-sm text-tinta2">mínimo {reais(a.minimo)}</span>}</span></li>)}</ul></div>}
          {loja.empresa.endereco && <p className="flex gap-3"><Icone nome="mapa" />{[loja.empresa.endereco, loja.empresa.cidade, loja.empresa.uf].filter(Boolean).join(', ')}</p>}
          <a className="botao-linha w-full" href={linkWhatsapp(loja.whatsapp)} target="_blank" rel="noreferrer"><IconeWhatsapp />Falar com a loja</a>
        </div>
      </Folha>
    </MotionConfig>
  )
}
