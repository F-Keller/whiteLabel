'use client'
import Link from 'next/link'
import { useState } from 'react'
import { novaLoja } from '@/app/admin/acoes'
import { Aviso, Bloco, Campo, Inteiro, Interruptor, reduzir, useAcao } from '@/components/painel/campos'
import { LinkSenha } from '@/components/painel/Equipe'
import { reais } from '@/lib/dinheiro'
import type { Plano } from '@/lib/admin'
import { MODELOS } from '@/lib/modelos'
import { criarSlug } from '@/lib/texto'
import type { Segmento } from '@/lib/tipos'

const base64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) }

export function NovaLoja({ planos, modeloLink }: { planos: Plano[]; modeloLink: string }) {
  const [f, setF] = useState({ nome: '', slug: '', segmento: 'lancheria' as Segmento, demonstracao: false, exemplos: true, diasTeste: 14 as number | null, planoId: '' })
  const [slugMexido, setSlugMexido] = useState(false)
  const [cor, setCor] = useState<string | null>(null)
  const [logo, setLogo] = useState<{ dados: string; url: string } | null>(null)
  const [dono, setDono] = useState({ nome: '', email: '' })
  const [feita, setFeita] = useState<{ id: string; link: string | null; nome: string; slug: string } | null>(null)
  const { indo, recado, executar } = useAcao()
  const m = (x: Partial<typeof f>) => setF((a) => ({ ...a, ...x }))
  if (feita) return (
    <div className="max-w-2xl space-y-4"><h1 className="text-3xl font-bold tracking-tight">{feita.nome} está no ar</h1><p className="text-lg">{modeloLink.replace('LINK', feita.slug)}</p>
      {feita.link ? <LinkSenha nome={dono.nome} link={feita.link} /> : dono.email && <p className="rounded-loja bg-[var(--via-verde)] p-4">Esta pessoa já tem senha. É só entrar com o e-mail de sempre.</p>}
      <div className="flex flex-wrap gap-2"><Link className="botao-cheio" href={`/painel/${feita.slug}/aparencia`}>Ajustar a aparência</Link><Link className="botao-linha" href={`/admin/lojas/${feita.id}`}>Dados da loja</Link><Link className="botao-linha" href="/admin">Voltar para as lojas</Link></div></div>
  )
  return (
    <form className="max-w-3xl" onSubmit={(e) => { e.preventDefault(); const slug = f.slug; executar(() => novaLoja({ ...f, planoId: f.planoId || null, diasTeste: f.diasTeste ?? 0, primaria: cor, logo: logo?.dados ?? null, dono: dono.email || dono.nome ? { ...dono, papel: 'dono' } : null }), '', (d) => setFeita({ ...d, nome: f.nome, slug })) }}>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Nova loja</h1>
      <Bloco titulo="Loja">
        <div role="radiogroup" aria-label="Modelo" className="grid grid-cols-3 gap-2">{(Object.keys(MODELOS) as Segmento[]).map((s) => <button key={s} type="button" role="radio" aria-checked={f.segmento === s} onClick={() => m({ segmento: s })} className={`min-h-14 rounded-loja border-2 px-2 font-semibold ${f.segmento === s ? 'border-primaria bg-suave' : 'border-linha'}`}>{MODELOS[s].nome}</button>)}</div>
        <Campo rotulo="Nome da loja"><input className="campo" required maxLength={60} value={f.nome} onChange={(e) => m({ nome: e.target.value, ...(slugMexido ? {} : { slug: criarSlug(e.target.value) }) })} /></Campo>
        <Campo rotulo="Link" ajuda={modeloLink.replace('LINK', f.slug || 'nome-da-loja')}><input className="campo" required maxLength={50} value={f.slug} onChange={(e) => { setSlugMexido(true); m({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }) }} /></Campo>
        <div className="flex flex-wrap items-center gap-6">
          <label className="botao-linha">{logo ? 'Trocar logo' : 'Enviar logo'}<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const a = e.target.files?.[0]; if (a) { const b = await reduzir(a, 800); setLogo({ dados: await base64(b), url: URL.createObjectURL(b) }) } }} /></label>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo && <img src={logo.url} alt="Logo escolhido" className="size-14 rounded-loja object-cover" />}
          <label className="flex items-center gap-3"><input type="color" className="size-12 rounded-loja border border-linha bg-papel p-1" value={cor ?? MODELOS[f.segmento].tema.primaria} onChange={(e) => setCor(e.target.value)} /><span className="font-semibold">Cor da marca</span></label>
        </div>
        <Interruptor rotulo="Já vir com produtos de exemplo" detalhe="Com áreas de entrega e promoções prontas. O lojista troca pelos dele." ligado={f.exemplos} aoMudar={(exemplos) => m({ exemplos })} />
        <Interruptor rotulo="Loja de demonstração" detalhe="Para mostrar na venda. Não vence e pode ser apagada depois." ligado={f.demonstracao} aoMudar={(demonstracao) => m({ demonstracao })} />
      </Bloco>
      {!f.demonstracao && <Bloco titulo="Plano"><div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Plano"><select className="campo" value={f.planoId} onChange={(e) => m({ planoId: e.target.value })}><option value="">Definir depois</option>{planos.map((p) => <option key={p.id} value={p.id}>{p.nome}, {reais(p.preco)} por mês</option>)}</select></Campo><Campo rotulo="Dias de teste"><Inteiro valor={f.diasTeste} aoMudar={(diasTeste) => m({ diasTeste })} /></Campo></div></Bloco>}
      <Bloco titulo="Dono" descricao="Opcional agora. Ao criar, você recebe um link para ele escolher a senha."><div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Nome"><input className="campo" maxLength={60} value={dono.nome} onChange={(e) => setDono({ ...dono, nome: e.target.value })} required={!!dono.email} /></Campo><Campo rotulo="E-mail"><input className="campo" type="email" value={dono.email} onChange={(e) => setDono({ ...dono, email: e.target.value })} required={!!dono.nome} /></Campo></div></Bloco>
      <div className="flex flex-wrap items-center gap-3"><button className="botao-cheio" disabled={indo}>{indo ? 'Criando' : 'Criar loja'}</button><Link href="/admin" className="botao-linha">Cancelar</Link><Aviso recado={recado} /></div>
    </form>
  )
}
