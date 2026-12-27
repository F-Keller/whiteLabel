'use client'
import { useEffect, useRef, useState } from 'react'
import { salvarAparencia } from '@/app/painel/[slug]/acoes'
import { Folha } from '@/components/ui/Folha'
import { FONTES } from '@/lib/modelos'
import type { EntradaAparencia } from '@/lib/painel'
import type { EstiloCartao, FonteId, Segmento, Tema } from '@/lib/tipos'
import { BarraSalvar, Bloco, Campo, Foto, Pagina, useAcao } from './campos'

const PALETAS: { nome: string; primaria: string; fundo: string }[] = [
  { nome: 'Ketchup', primaria: '#c8102e', fundo: '#fff6dc' }, { nome: 'Folha', primaria: '#24573f', fundo: '#f4f7f2' }, { nome: 'Índigo', primaria: '#27408b', fundo: '#ffffff' }, { nome: 'Uva', primaria: '#6a1b5e', fundo: '#fdf4f8' },
  { nome: 'Laranja', primaria: '#c2410c', fundo: '#fff8f0' }, { nome: 'Piscina', primaria: '#0b6e7f', fundo: '#eef9fa' }, { nome: 'Grafite', primaria: '#23272f', fundo: '#f3f4f6' }, { nome: 'Noite', primaria: '#ffc247', fundo: '#171b26' },
]
const ESTILOS: [EstiloCartao, string, string][] = [['lista', 'Lista', 'Texto e foto lado a lado'], ['grade', 'Grade', 'Fotos grandes, duas por linha'], ['cardapio', 'Cardápio', 'Linhas simples, foto pequena']]
const CANTOS: [number, string][] = [[0, 'Retos'], [6, 'Suaves'], [12, 'Médios'], [20, 'Redondos']]

export function Aparencia({ slug, inicial, segmento }: { slug: string; inicial: EntradaAparencia; segmento: Segmento }) {
  const [f, setF] = useState(inicial)
  const [previa, setPrevia] = useState(false)
  const { indo, recado, executar } = useAcao()
  const m = (x: Partial<EntradaAparencia>) => setF((a) => ({ ...a, ...x }))
  const t = (x: Partial<Tema>) => setF((a) => ({ ...a, tema: { ...a.tema, ...x } }))
  const cor = (campo: 'primaria' | 'fundo', rotulo: string) => <label className="flex items-center gap-3"><input type="color" className="size-12 rounded-loja border border-linha bg-papel p-1" value={f.tema[campo]} onChange={(e) => t({ [campo]: e.target.value })} /><span className="font-semibold">{rotulo}</span></label>
  const opcao = (ligada: boolean) => `rounded-loja border-2 p-3 text-left ${ligada ? 'border-primaria bg-suave' : 'border-linha bg-papel'}`
  return (
    <Pagina larga titulo="Aparência" descricao="As mudanças aparecem na prévia na hora. Os clientes só veem depois de salvar." acoes={<button type="button" className="botao-linha xl:hidden" onClick={() => setPrevia(true)}>Ver prévia</button>}>
      <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
        <form onSubmit={(e) => { e.preventDefault(); executar(() => salvarAparencia(slug, f), 'Aparência salva') }}>
          <Bloco titulo="Marca">
            <div className="flex flex-wrap gap-5"><Foto slug={slug} rotulo="Logo" valor={f.logo} aoMudar={(logo) => m({ logo })} className="w-28" /><Foto slug={slug} rotulo="Capa" proporcao="aspect-[2/1]" valor={f.capa} aoMudar={(capa) => m({ capa })} className="w-64 max-w-full" /></div>
            <Campo rotulo="Nome da loja"><input className="campo" required maxLength={60} value={f.nome} onChange={(e) => m({ nome: e.target.value })} /></Campo>
            <Campo rotulo="Frase de apresentação"><input className="campo" maxLength={160} value={f.descricao} onChange={(e) => m({ descricao: e.target.value })} /></Campo>
            <Campo rotulo="Faixa de aviso" ajuda="Uma linha colorida abaixo da capa. Deixe vazio para esconder."><input className="campo" maxLength={120} placeholder={segmento === 'moda' ? 'Frete grátis acima de R$ 300' : 'Terça tem promoção'} value={f.textos.aviso} onChange={(e) => m({ textos: { aviso: e.target.value } })} /></Campo>
          </Bloco>
          <Bloco titulo="Cores" descricao="Se uma combinação ficar difícil de ler, o sistema ajusta o texto sozinho.">
            <div className="flex flex-wrap gap-2">{PALETAS.map((p) => <button key={p.nome} type="button" aria-pressed={f.tema.primaria === p.primaria && f.tema.fundo === p.fundo} onClick={() => t({ primaria: p.primaria, fundo: p.fundo })} className={`flex min-h-11 items-center gap-2 rounded-loja border-2 px-3 font-semibold ${f.tema.primaria === p.primaria && f.tema.fundo === p.fundo ? 'border-primaria' : 'border-linha'}`}><span className="flex overflow-hidden rounded-full border border-linha"><span className="h-5 w-3" style={{ background: p.primaria }} /><span className="h-5 w-3" style={{ background: p.fundo }} /></span>{p.nome}</button>)}</div>
            <div className="flex flex-wrap gap-6">{cor('primaria', 'Cor da marca')}{cor('fundo', 'Fundo')}</div>
          </Bloco>
          <Bloco titulo="Letras"><div role="radiogroup" aria-label="Letras" className="grid gap-2 sm:grid-cols-2">{(Object.keys(FONTES) as FonteId[]).map((k) => <button key={k} type="button" role="radio" aria-checked={f.tema.fonte === k} onClick={() => t({ fonte: k })} className={opcao(f.tema.fonte === k)}><span className="block text-2xl leading-tight" style={{ fontFamily: FONTES[k].titulo }}>{f.nome || 'Sua loja'}</span><span className="text-sm text-tinta2">{FONTES[k].nome}</span></button>)}</div></Bloco>
          <Bloco titulo="Produtos">
            <div role="radiogroup" aria-label="Estilo dos produtos" className="grid gap-2 sm:grid-cols-3">{ESTILOS.map(([k, n, d]) => <button key={k} type="button" role="radio" aria-checked={f.tema.cartao === k} onClick={() => t({ cartao: k })} className={opcao(f.tema.cartao === k)}><strong className="block">{n}</strong><span className="text-sm text-tinta2">{d}</span></button>)}</div>
            <div role="radiogroup" aria-label="Cantos" className="flex flex-wrap gap-2">{CANTOS.map(([v, n]) => <button key={v} type="button" role="radio" aria-checked={f.tema.cantos === v} onClick={() => t({ cantos: v })} className={`min-h-11 border-2 px-4 font-semibold ${f.tema.cantos === v ? 'border-primaria bg-suave' : 'border-linha'}`} style={{ borderRadius: v }}>{n}</button>)}</div>
          </Bloco>
          <Bloco titulo="Banners" descricao="Fotos largas que aparecem antes dos produtos, para campanhas. Até 5.">
            <div className="flex flex-wrap gap-4">{f.banners.map((b) => <Foto key={b} slug={slug} rotulo="Banner" proporcao="aspect-[5/2]" className="w-60" valor={b} aoMudar={(n) => m({ banners: n ? f.banners.map((x) => (x === b ? n : x)) : f.banners.filter((x) => x !== b) })} />)}
              {f.banners.length < 5 && <Foto key={`novo-${f.banners.length}`} slug={slug} rotulo="Novo banner" proporcao="aspect-[5/2]" className="w-60" valor={null} aoMudar={(n) => n && m({ banners: [...f.banners, n] })} />}</div>
          </Bloco>
          <BarraSalvar indo={indo} recado={recado}>Salvar aparência</BarraSalvar>
        </form>
        <div className="hidden xl:block"><div className="sticky top-6 h-[min(48rem,calc(100dvh-3rem))] overflow-hidden rounded-[2.2rem] border-[10px] border-tinta bg-papel"><Quadro slug={slug} f={f} /></div></div>
      </div>
      <Folha aberta={previa} aoFechar={() => setPrevia(false)} titulo="Prévia"><div className="h-[80dvh]"><Quadro slug={slug} f={f} /></div></Folha>
    </Pagina>
  )
}
function Quadro({ slug, f }: { slug: string; f: EntradaAparencia }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const atual = useRef(f)
  useEffect(() => {
    atual.current = f
    ref.current?.contentWindow?.postMessage({ tipo: 'aparencia', loja: f }, location.origin)
  }, [f])
  useEffect(() => {
    const ouvir = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.tipo === 'previa-pronta') ref.current?.contentWindow?.postMessage({ tipo: 'aparencia', loja: atual.current }, location.origin) }
    addEventListener('message', ouvir)
    return () => removeEventListener('message', ouvir)
  }, [])
  return <iframe ref={ref} src={`/previa/${slug}`} title="Prévia da loja no celular" className="size-full" />
}
