'use client'
import Link from 'next/link'
import { useState } from 'react'
import { excluirCategoria, marcarEsgotado, ordenar, salvarCategoria } from '@/app/painel/[slug]/acoes'
import { Icone } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import { semAcento } from '@/lib/texto'
import type { Categoria, Produto } from '@/lib/tipos'
import { Aviso, Confirmar, Interruptor, Pagina, useAcao } from './campos'
import { useCentral } from './Central'

const estoqueTexto = (p: Produto) => {
  const n = p.variacoes.length ? p.variacoes.map((v) => v.estoque).filter((e): e is number => e != null) : p.estoque == null ? [] : [p.estoque]
  if (!n.length) return ''
  const t = n.reduce((a, b) => a + b, 0)
  return t ? `${t} em estoque` : 'Sem estoque'
}
const mover = <T,>(l: T[], i: number, d: number) => { const n = [...l]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); return n }

export function Catalogo({ categorias, produtos, titulo }: { categorias: Categoria[]; produtos: Produto[]; titulo: string }) {
  const { loja, papel } = useCentral()
  const dono = papel === 'dono' && !loja.leitura
  const base = `/painel/${loja.slug}/catalogo`
  const [busca, setBusca] = useState('')
  const [organizar, setOrganizar] = useState(false)
  const [editando, setEditando] = useState<{ id: string | null; nome: string } | null>(null)
  const { indo, recado, executar } = useAcao()
  const termo = semAcento(busca)
  const visiveis = produtos.filter((p) => !termo || semAcento(p.nome).includes(termo))
  const setas = (lista: { id: string; nome: string }[], i: number, tabela: 'categorias' | 'produtos') => (
    <span className="flex">
      <button type="button" className="grid size-11 place-items-center disabled:opacity-30" disabled={!i || indo} aria-label={`Subir ${lista[i].nome}`} onClick={() => executar(() => ordenar(loja.slug, tabela, mover(lista, i, -1).map((x) => x.id)), '')}><span className="rotate-90"><Icone nome="voltar" /></span></button>
      <button type="button" className="grid size-11 place-items-center disabled:opacity-30" disabled={i === lista.length - 1 || indo} aria-label={`Descer ${lista[i].nome}`} onClick={() => executar(() => ordenar(loja.slug, tabela, mover(lista, i, 1).map((x) => x.id)), '')}><span className="-rotate-90"><Icone nome="voltar" /></span></button>
    </span>
  )
  const formCategoria = editando && (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); executar(() => salvarCategoria(loja.slug, editando), 'Categoria salva', () => setEditando(null)) }}>
      <input className="campo max-w-64" aria-label="Nome da categoria" autoFocus required maxLength={40} value={editando.nome} onChange={(e) => setEditando({ ...editando, nome: e.target.value })} /><button className="botao-cheio" disabled={indo}>Salvar</button><button type="button" className="min-h-11 px-2 underline" onClick={() => setEditando(null)}>Cancelar</button>
    </form>
  )
  return (
    <Pagina titulo={titulo} acoes={dono && <div className="flex flex-wrap gap-2"><Link href={`${base}/novo`} className="botao-cheio"><Icone nome="mais" />Novo produto</Link><button type="button" className="botao-linha" aria-pressed={organizar} onClick={() => setOrganizar(!organizar)}>{organizar ? 'Pronto' : 'Organizar'}</button><Link href={`${base}/importar`} className="botao-linha">Importar planilha</Link></div>}>
      <div className="mb-4 flex flex-wrap items-center gap-3"><input type="search" className="campo max-w-sm" placeholder="Buscar produto" aria-label="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} /><Aviso recado={recado} /></div>
      {categorias.map((c, ic) => {
        const lista = visiveis.filter((p) => p.categoriaId === c.id)
        if (termo && !lista.length) return null
        return (
          <section key={c.id} className="mb-7">
            <header className="mb-2 flex min-h-11 flex-wrap items-center gap-2">
              {editando?.id === c.id ? formCategoria : <h2 className="mr-auto text-xl">{c.nome}</h2>}
              {organizar && editando?.id !== c.id && <>{setas(categorias, ic, 'categorias')}<button type="button" className="botao-linha" onClick={() => setEditando({ id: c.id, nome: c.nome })}>Renomear</button>{!produtos.some((p) => p.categoriaId === c.id) && <Confirmar pergunta="Excluir a categoria?" sim="Excluir" acao={() => executar(() => excluirCategoria(loja.slug, c.id), 'Categoria excluída')}>Excluir</Confirmar>}</>}
            </header>
            <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">
              {lista.map((p, i) => (
                <li key={p.id} className={`flex items-center gap-3 p-2.5 pr-3 ${p.ativo ? '' : 'opacity-60'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.imagem ? <img src={`/img/${p.imagem}?w=200`} alt="" loading="lazy" className="size-14 shrink-0 rounded-[7px] object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-[7px] bg-fundo text-tinta2"><Icone nome="sacola" /></span>}
                  <span className="min-w-0 flex-1">{dono ? <Link href={`${base}/${p.id}`} className="block truncate font-semibold underline-offset-4 hover:underline">{p.nome}</Link> : <span className="block truncate font-semibold">{p.nome}</span>}
                    <span className="block text-sm text-tinta2">{[reais(p.preco), estoqueTexto(p), !p.ativo && 'Escondido da loja', p.destaque && 'Destaque'].filter(Boolean).join(', ')}</span></span>
                  {organizar ? setas(lista, i, 'produtos') : <span className="flex items-center gap-2 text-sm"><span className={p.esgotado ? 'font-semibold' : 'text-tinta2'}>{p.esgotado ? 'Esgotado' : 'À venda'}</span><Interruptor soIcone rotulo={`${p.nome} à venda`} ligado={!p.esgotado} disabled={indo || loja.leitura} aoMudar={(v) => executar(() => marcarEsgotado(loja.slug, p.id, !v), '')} /></span>}
                </li>
              ))}
              {!lista.length && <li className="p-4 text-tinta2">Nenhum produto nesta categoria.{dono && <> <Link className="font-semibold text-destaque underline" href={`${base}/novo?categoria=${c.id}`}>Colocar o primeiro</Link></>}</li>}
            </ul>
          </section>
        )
      })}
      {termo && !visiveis.length && <p className="text-tinta2">Nenhum produto com esse nome.</p>}
      {dono && !termo && (editando && !editando.id ? formCategoria : <button type="button" className="botao-linha" onClick={() => setEditando({ id: null, nome: '' })}><Icone nome="mais" />Nova categoria</button>)}
    </Pagina>
  )
}
