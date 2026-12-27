'use client'
import { MotionConfig } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { pausar as acaoPausar } from '@/app/painel/[slug]/acoes'
import { Folha } from '@/components/ui/Folha'
import { Icone, type NomeIcone } from '@/components/ui/Icone'
import type { Pedido } from '@/lib/pedidos'
import type { Papel, Segmento } from '@/lib/tipos'

type LojaPainel = { slug: string; nome: string; segmento: Segmento; fuso: string; link: string; leitura: boolean }
type Central = { loja: LojaPainel; papel: Papel; pedidos: Pedido[]; carregou: boolean; semConexao: boolean; atualizar: () => Promise<void>; som: boolean; alternarSom: () => void; pausada: boolean; pausar: (v: boolean) => void }
const Contexto = createContext<Central | null>(null)
export const useCentral = () => useContext(Contexto)!

/** Campainha de balcão: dois toques de sino, sem arquivo de áudio. */
function campainha(ctx: AudioContext) {
  for (const inicio of [0, 0.22]) for (const [freq, vol, dura] of [[1760, 0.35, 1.4], [4860, 0.12, 0.5]]) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    const t = ctx.currentTime + inicio
    o.frequency.value = freq
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dura)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + dura)
  }
}

type Item = { href: string; nome: string; icone: NomeIcone; dono?: boolean }
const ITENS = (seg: Segmento): { grupo: string; itens: Item[] }[] => [
  { grupo: 'Dia a dia', itens: [{ href: '', nome: 'Pedidos', icone: 'lista' }, { href: '/catalogo', nome: seg === 'moda' ? 'Catálogo' : 'Cardápio', icone: 'sacola' }, { href: '/clientes', nome: 'Clientes', icone: 'usuario' }] },
  { grupo: 'Vender mais', itens: [{ href: '/regras', nome: 'Promoções e cupons', icone: 'cupom', dono: true }, { href: '/divulgar', nome: 'Divulgar', icone: 'link' }, { href: '/relatorios', nome: 'Relatórios', icone: 'grafico', dono: true }] },
  { grupo: 'Sua loja', itens: [{ href: '/aparencia', nome: 'Aparência', icone: 'pincel', dono: true }, { href: '/funcionamento', nome: 'Horários e pagamento', icone: 'relogio', dono: true }, { href: '/entrega', nome: 'Entrega', icone: 'moto', dono: true }, { href: '/empresa', nome: 'Contato e empresa', icone: 'loja', dono: true }, { href: '/equipe', nome: 'Equipe', icone: 'ajustes', dono: true }, { href: '/historico', nome: 'Histórico', icone: 'historico', dono: true }] },
]

export function Painel({ loja, papel, inicial, avisos, usuario, sair, trocar, children }: { loja: LojaPainel; papel: Papel; inicial: { pedidos: Pedido[]; pausada: boolean }; avisos: React.ReactNode; usuario: string; sair: () => Promise<void>; trocar: { href: string; nome: string } | null; children: React.ReactNode }) {
  const [pedidos, setPedidos] = useState(inicial.pedidos)
  const [pausada, setPausada] = useState(inicial.pausada)
  const [som, setSom] = useState(false)
  const [semConexao, setSemConexao] = useState(false)
  const [menu, setMenu] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const conhecidos = useRef(new Set(inicial.pedidos.map((p) => p.id)))
  const caminho = usePathname()
  const base = `/painel/${loja.slug}`

  const atualizar = useCallback(async () => {
    try {
      const r = await fetch(`/api/painel/${loja.slug}/pedidos`, { cache: 'no-store' })
      if (r.redirected || r.status === 404) return location.assign('/entrar')
      const d: { pedidos: Pedido[]; pausada: boolean } = await r.json()
      setPedidos(d.pedidos); setPausada(d.pausada); setSemConexao(false)
      const novo = d.pedidos.some((p) => p.status === 'recebido' && !conhecidos.current.has(p.id))
      d.pedidos.forEach((p) => conhecidos.current.add(p.id))
      if (novo && audio.current?.state === 'running') campainha(audio.current)
    } catch { setSemConexao(true) }
  }, [loja.slug])
  useEffect(() => { const t = setInterval(atualizar, 5000); return () => clearInterval(t) }, [atualizar])

  const esperando = pedidos.filter((p) => p.status === 'recebido').length
  // Repete o toque enquanto houver pedido sem resposta.
  useEffect(() => {
    if (!som || !esperando) return
    const t = setInterval(() => audio.current && campainha(audio.current), 20_000)
    return () => clearInterval(t)
  }, [som, esperando])
  useEffect(() => { const t = setTimeout(() => { document.title = (esperando ? `(${esperando}) ` : '') + document.title.replace(/^\(\d+\) /, '') }, 50); return () => clearTimeout(t) }, [esperando, caminho])
  useEffect(() => setMenu(false), [caminho])

  function alternarSom() {
    if (som) { void audio.current?.suspend(); return setSom(false) }
    audio.current ??= new AudioContext()
    void audio.current.resume().then(() => { setSom(true); campainha(audio.current!) })
  }
  async function pausar(v: boolean) {
    setPausada(v)
    const r = await acaoPausar(loja.slug, v).catch(() => null)
    if (!r?.ok) setPausada(!v)
  }

  const grupos = ITENS(loja.segmento).map((g) => ({ ...g, itens: g.itens.filter((i) => papel === 'dono' || !i.dono) })).filter((g) => g.itens.length)
  const ativo = (href: string) => (href ? caminho.startsWith(base + href) : caminho === base)
  const lista = (
    <nav aria-label="Painel" className="space-y-4">
      {grupos.map((g) => (
        <div key={g.grupo}><p className="mb-1 px-3 text-sm text-tinta2">{g.grupo}</p>
          <ul>{g.itens.map((i) => <li key={i.href}><Link href={base + i.href} aria-current={ativo(i.href) ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-loja px-3 font-semibold lg:min-h-10 ${ativo(i.href) ? 'bg-suave text-destaque' : 'hover:bg-fundo'}`}><Icone nome={i.icone} /><span className="flex-1">{i.nome}</span>{!i.href && esperando > 0 && <span className="grid min-w-6 place-items-center rounded-full bg-[var(--via-amarela)] px-1.5 text-sm tabular-nums text-tinta">{esperando}</span>}</Link></li>)}</ul>
        </div>
      ))}
      <div className="border-t border-linha pt-3">
        <a href={loja.link} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-loja px-3 font-semibold hover:bg-fundo"><Icone nome="loja" />Ver minha loja</a>
        {trocar && <Link href={trocar.href} className="flex min-h-11 items-center gap-3 rounded-loja px-3 font-semibold hover:bg-fundo"><Icone nome="voltar" />{trocar.nome}</Link>}
        <form action={sair}><button className="flex min-h-11 w-full items-center gap-3 rounded-loja px-3 text-left font-semibold hover:bg-fundo"><Icone nome="sair" /><span>Sair<span className="block text-sm font-normal text-tinta2">{usuario}</span></span></button></form>
      </div>
    </nav>
  )
  const todos = grupos.flatMap((g) => g.itens)
  const barra = ['', '/catalogo', papel === 'dono' ? '/regras' : '/clientes'].map((h) => todos.find((i) => i.href === h)!)

  return (
    <Contexto value={{ loja, papel, pedidos, carregou: true, semConexao, atualizar, som, alternarSom, pausada, pausar }}>
      <MotionConfig reducedMotion="user">
        <div className="sistema min-h-dvh bg-fundo font-texto text-tinta lg:grid lg:grid-cols-[16.5rem_1fr]">
          <aside className="sem-barra sticky top-0 hidden h-dvh overflow-y-auto border-r border-linha bg-papel p-3 lg:block"><p className="px-3 pb-4 pt-2 text-xl font-bold leading-tight">{loja.nome}</p>{lista}</aside>
          <main className="min-w-0 px-4 pb-28 pt-4 lg:px-8 lg:pb-10 lg:pt-6">
            {avisos}
            {semConexao && <p role="alert" className="mb-4 flex items-center gap-2 rounded-loja bg-[var(--via-rosa)] px-4 py-3 font-semibold"><Icone nome="alerta" />Sem conexão. Os pedidos novos não estão aparecendo.</p>}
            {children}
          </main>
          <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-linha bg-papel pb-[env(safe-area-inset-bottom)] lg:hidden">
            {barra.map((i) => <Link key={i.href} href={base + i.href} aria-current={ativo(i.href) ? 'page' : undefined} className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-semibold ${ativo(i.href) ? 'text-destaque' : 'text-tinta2'}`}><Icone nome={i.icone} tam={22} />{i.href === '/regras' ? 'Promoções' : i.nome}{!i.href && esperando > 0 && <span className="absolute left-1/2 top-1.5 ml-2 grid min-w-5 place-items-center rounded-full bg-[var(--via-amarela)] px-1 text-xs text-tinta">{esperando}</span>}</Link>)}
            <button type="button" onClick={() => setMenu(true)} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-semibold text-tinta2"><Icone nome="ajustes" tam={22} />Menu</button>
          </nav>
          <Folha aberta={menu} aoFechar={() => setMenu(false)} titulo={loja.nome}><div className="overflow-y-auto bg-papel p-3 pb-8">{lista}</div></Folha>
        </div>
      </MotionConfig>
    </Contexto>
  )
}
