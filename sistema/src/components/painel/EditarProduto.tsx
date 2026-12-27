'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { excluirProduto, salvarProduto } from '@/app/painel/[slug]/acoes'
import { Icone } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import type { Categoria, Grupo, Produto, Segmento } from '@/lib/tipos'
import { BarraSalvar, Bloco, Campo, Confirmar, Dinheiro, Foto, Inteiro, Interruptor, Pagina, useAcao } from './campos'

type Eixo = { nome: string; texto: string }
type Var = { id: string | null; opcoes: Record<string, string>; preco: number | null; estoque: number | null; estoqueVisto: number | null; esgotado: boolean }
type GrupoForm = { id: string | null; nome: string; minimo: number; maximo: number; itens: { id: string; nome: string; preco: number | null; esgotado?: boolean }[] }

const separar = (t: string) => { const v = t.split(/[,\n]/).map((x) => x.trim()).filter(Boolean); return v.filter((x, i) => v.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i) }
const validos = (es: Eixo[]) => es.map((e) => ({ nome: e.nome.trim(), valores: separar(e.texto) })).filter((e) => e.nome && e.valores.length)
const chave = (o: Record<string, string>) => JSON.stringify(Object.entries(o).sort())
const combinar = (es: { nome: string; valores: string[] }[]) => (es.length ? es.reduce<Record<string, string>[]>((a, e) => a.flatMap((x) => e.valores.map((v) => ({ ...x, [e.nome]: v }))), [{}]) : [])
/** Ao renomear uma opção, o preço e o estoque daquela posição continuam com ela. */
function recalcular(antes: Var[], de: Eixo[], para: Eixo[]): Var[] {
  const [a, b] = [validos(de), validos(para)]
  const mesmaForma = a.length === b.length && a.every((e, i) => e.valores.length === b[i].valores.length)
  return combinar(b).map((opcoes, i) => {
    const achada = antes.find((v) => chave(v.opcoes) === chave(opcoes)) ?? (mesmaForma ? antes[i] : undefined)
    return achada ? { ...achada, opcoes } : { id: null, opcoes, preco: null, estoque: null, estoqueVisto: null, esgotado: false }
  })
}
const novoId = () => crypto.randomUUID()
const copiarGrupos = (gs: Grupo[]): GrupoForm[] => gs.map((g) => ({ ...g, id: null, itens: g.itens.map((i) => ({ ...i, id: novoId() })) }))

export function EditarProduto({ slug, segmento, produto, copia, categorias, categoriaInicial, comAdicionais }: { slug: string; segmento: Segmento; produto: Produto | null; copia: boolean; categorias: Categoria[]; categoriaInicial?: string; comAdicionais: { id: string; nome: string; grupos: Grupo[] }[] }) {
  const p = produto
  const id = copia ? null : (p?.id ?? null)
  const router = useRouter()
  const voltar = `/painel/${slug}/catalogo`
  const { indo, recado, executar } = useAcao()
  const [f, setF] = useState({
    nome: p ? (copia ? `${p.nome} (cópia)` : p.nome) : '', descricao: p?.descricao ?? '', categoriaId: p?.categoriaId ?? categoriaInicial ?? categorias[0]?.id ?? '', preco: p?.preco ?? null, imagem: p?.imagem ?? null,
    destaque: p?.destaque ?? false, ativo: p?.ativo ?? true, esgotado: p?.esgotado ?? false, permiteObs: p?.permiteObs ?? segmento !== 'moda', estoque: copia ? null : (p?.estoque ?? null),
  })
  const m = (x: Partial<typeof f>) => setF((a) => ({ ...a, ...x }))
  const [eixos, setEixos] = useState<Eixo[]>(p?.eixos.map((e) => ({ nome: e.nome, texto: e.valores.join(', ') })) ?? [])
  const [vars, setVars] = useState<Var[]>(p?.variacoes.map((v) => ({ ...v, id: copia ? null : v.id, estoqueVisto: copia ? null : v.estoque })) ?? [])
  const [grupos, setGrupos] = useState<GrupoForm[]>(p ? (copia ? copiarGrupos(p.grupos) : p.grupos) : [])
  const mudarEixos = (n: Eixo[]) => { setVars(recalcular(vars, eixos, n)); setEixos(n) }
  const mv = (i: number, x: Partial<Var>) => setVars(vars.map((v, n) => (n === i ? { ...v, ...x } : v)))
  const mg = (i: number, x: Partial<GrupoForm>) => setGrupos(grupos.map((g, n) => (n === i ? { ...g, ...x } : g)))
  const incompletos = useMemo(() => eixos.some((e) => !e.nome.trim() !== !separar(e.texto).length), [eixos])
  const sugestoes = (segmento === 'moda' ? [['Tamanho', 'P, M, G, GG'], ['Cor', 'Preto, Branco']] : [['Tamanho', 'Pequeno, Grande'], ['Porção', 'Individual, Para dois']]).filter(([n]) => !eixos.some((e) => e.nome.toLowerCase() === n.toLowerCase()))

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    const dados = { ...f, id, estoqueVisto: copia ? null : (p?.estoque ?? null), eixos: validos(eixos), variacoes: vars, grupos }
    executar(() => salvarProduto(slug, dados), 'Produto salvo', (novo) => { if (!id) router.replace(`${voltar}/${novo}`); else router.refresh() })
  }
  return (
    <Pagina titulo={id ? f.nome || 'Produto' : 'Novo produto'} acoes={<Link href={voltar} className="inline-flex min-h-11 items-center gap-2 font-semibold"><Icone nome="voltar" />Voltar</Link>}>
      <form onSubmit={enviar}>
        <Bloco>
          <div className="flex flex-col gap-5 sm:flex-row">
            <Foto slug={slug} rotulo="Foto" valor={f.imagem} aoMudar={(imagem) => m({ imagem })} proporcao="aspect-4/5" className="w-36 shrink-0" />
            <div className="flex-1 space-y-4">
              <Campo rotulo="Nome"><input className="campo" required maxLength={80} value={f.nome} onChange={(e) => m({ nome: e.target.value })} /></Campo>
              <Campo rotulo="Descrição"><textarea className="campo min-h-24" maxLength={600} value={f.descricao} onChange={(e) => m({ descricao: e.target.value })} placeholder={segmento === 'moda' ? 'Tecido, caimento, medidas' : 'Ingredientes e tamanho da porção'} /></Campo>
              <div className="grid grid-cols-2 gap-4"><Campo rotulo="Preço"><Dinheiro required valor={f.preco} aoMudar={(preco) => m({ preco })} /></Campo>
                <Campo rotulo="Categoria"><select className="campo" required value={f.categoriaId} onChange={(e) => m({ categoriaId: e.target.value })}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></Campo></div>
              {!categorias.length && <p className="font-semibold">Crie uma categoria antes, na tela anterior.</p>}
            </div>
          </div>
        </Bloco>

        <Bloco titulo="Variações" descricao="Escolhas que mudam o produto, como tamanho e cor. Cada combinação pode ter preço e estoque próprios.">
          {eixos.map((e, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[12rem_1fr_auto]">
              <input className="campo" aria-label="Nome da variação" placeholder="Tamanho" maxLength={30} value={e.nome} onChange={(x) => mudarEixos(eixos.map((y, n) => (n === i ? { ...y, nome: x.target.value } : y)))} />
              <input className="campo col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto" aria-label={`Opções de ${e.nome || 'variação'}, separadas por vírgula`} placeholder="P, M, G" value={e.texto} onChange={(x) => mudarEixos(eixos.map((y, n) => (n === i ? { ...y, texto: x.target.value } : y)))} />
              <button type="button" className="grid size-11 place-items-center" aria-label={`Remover ${e.nome || 'variação'}`} onClick={() => mudarEixos(eixos.filter((_, n) => n !== i))}><Icone nome="lixo" /></button>
            </div>
          ))}
          {eixos.length < 3 && <div className="flex flex-wrap gap-2">{sugestoes.map(([nome, texto]) => <button key={nome} type="button" className="botao-linha" onClick={() => mudarEixos([...eixos, { nome, texto }])}><Icone nome="mais" />{nome}</button>)}<button type="button" className="botao-linha" onClick={() => mudarEixos([...eixos, { nome: '', texto: '' }])}><Icone nome="mais" />Outra</button></div>}
          {incompletos && <p className="text-sm font-semibold">Preencha o nome e as opções, separadas por vírgula.</p>}
          {vars.length > 0 && (
            <ul className="divide-y divide-linha border-t border-linha">
              <li aria-hidden className="hidden grid-cols-[1fr_9rem_8rem_auto] gap-3 py-2 text-sm text-tinta2 sm:grid"><span>Combinação</span><span>Preço</span><span>Estoque</span><span>À venda</span></li>
              {vars.map((v, i) => {
                const nome = Object.values(v.opcoes).join(', ')
                return <li key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-x-3 gap-y-2 py-2.5 sm:grid-cols-[1fr_9rem_8rem_auto]"><strong className="col-span-3 sm:col-span-1">{nome}</strong><Dinheiro aria-label={`Preço de ${nome}`} placeholder={f.preco != null ? reais(f.preco).slice(3) : ''} valor={v.preco} aoMudar={(preco) => mv(i, { preco })} /><Inteiro aria-label={`Estoque de ${nome}`} placeholder="Sem controle" valor={v.estoque} aoMudar={(estoque) => mv(i, { estoque })} /><Interruptor soIcone rotulo={`${nome} à venda`} ligado={!v.esgotado} aoMudar={(x) => mv(i, { esgotado: !x })} /></li>
              })}
              <li className="pt-3 text-sm text-tinta2">Preço vazio usa o preço do produto. Estoque vazio não controla quantidade; zero aparece como esgotado.</li>
            </ul>
          )}
        </Bloco>

        <Bloco titulo="Adicionais" descricao='Extras que o cliente escolhe, com preço ou não. Exemplo: "Escolha até 3 molhos".'>
          {grupos.map((g, i) => (
            <fieldset key={i} className="space-y-3 rounded-loja border border-linha p-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_7rem_7rem_auto] sm:items-end">
                <Campo rotulo="Nome do grupo" className="col-span-2 sm:col-span-1"><input className="campo" required maxLength={60} placeholder="Molhos" value={g.nome} onChange={(e) => mg(i, { nome: e.target.value })} /></Campo>
                <Campo rotulo="Mínimo"><Inteiro valor={g.minimo} aoMudar={(v) => mg(i, { minimo: v ?? 0 })} /></Campo><Campo rotulo="Máximo"><Inteiro valor={g.maximo} aoMudar={(v) => mg(i, { maximo: v ?? 0 })} /></Campo>
                <button type="button" className="botao-linha col-span-2 sm:col-span-1" onClick={() => setGrupos(grupos.filter((_, n) => n !== i))}>Remover grupo</button>
              </div>
              <ul className="space-y-2">{g.itens.map((it, k) => {
                const mi = (x: Partial<typeof it>) => mg(i, { itens: g.itens.map((y, n) => (n === k ? { ...y, ...x } : y)) })
                return <li key={it.id} className="grid grid-cols-[1fr_7.5rem_auto_auto] items-center gap-2"><input className="campo" required aria-label="Nome do adicional" placeholder="Bacon" maxLength={60} value={it.nome} onChange={(e) => mi({ nome: e.target.value })} /><Dinheiro required aria-label={`Preço de ${it.nome || 'adicional'}`} valor={it.preco} aoMudar={(preco) => mi({ preco })} /><Interruptor soIcone rotulo={`${it.nome || 'Adicional'} à venda`} ligado={!it.esgotado} aoMudar={(v) => mi({ esgotado: !v })} /><button type="button" className="grid size-11 place-items-center" aria-label={`Remover ${it.nome || 'adicional'}`} onClick={() => mg(i, { itens: g.itens.filter((_, n) => n !== k) })}><Icone nome="lixo" /></button></li>
              })}</ul>
              <button type="button" className="botao-linha" onClick={() => mg(i, { itens: [...g.itens, { id: novoId(), nome: '', preco: 0 }] })}><Icone nome="mais" />Adicional</button>
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="botao-linha" onClick={() => setGrupos([...grupos, { id: null, nome: '', minimo: 0, maximo: 3, itens: [{ id: novoId(), nome: '', preco: 0 }] }])}><Icone nome="mais" />Novo grupo</button>
            {comAdicionais.length > 0 && <select className="campo max-w-72" aria-label="Copiar adicionais de outro produto" value="" onChange={(e) => { const x = comAdicionais.find((y) => y.id === e.target.value); if (x) setGrupos([...grupos, ...copiarGrupos(x.grupos)]) }}><option value="">Copiar de outro produto</option>{comAdicionais.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>}
          </div>
        </Bloco>

        <Bloco titulo="Venda">
          {!vars.length && <Campo rotulo="Estoque" ajuda="Deixe vazio para não controlar quantidade." className="max-w-56"><Inteiro placeholder="Sem controle" valor={f.estoque} aoMudar={(estoque) => m({ estoque })} /></Campo>}
          <Interruptor rotulo="Mostrar na loja" detalhe="Desligado, o produto some da vitrine, mas continua salvo." ligado={f.ativo} aoMudar={(ativo) => m({ ativo })} />
          <Interruptor rotulo="À venda" detalhe="Desligado, aparece como esgotado." ligado={!f.esgotado} aoMudar={(v) => m({ esgotado: !v })} />
          <Interruptor rotulo="Destaque" detalhe="Aparece no começo da loja." ligado={f.destaque} aoMudar={(destaque) => m({ destaque })} />
          <Interruptor rotulo="Aceitar observação do cliente" detalhe={segmento === 'moda' ? 'Exemplo: embrulhar para presente.' : 'Exemplo: sem cebola.'} ligado={f.permiteObs} aoMudar={(permiteObs) => m({ permiteObs })} />
        </Bloco>
        <BarraSalvar indo={indo} recado={recado} extra={id && <><Link className="botao-linha" href={`${voltar}/novo?copiar=${id}`}>Duplicar</Link><Confirmar pergunta="Excluir este produto?" sim="Excluir" acao={() => executar(() => excluirProduto(slug, id), '', () => router.replace(voltar))}>Excluir</Confirmar></>}>Salvar produto</BarraSalvar>
      </form>
    </Pagina>
  )
}
