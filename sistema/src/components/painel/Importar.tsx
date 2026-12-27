'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { importar } from '@/app/painel/[slug]/acoes'
import { Icone } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import { lerProdutos, MODELO_CSV } from '@/lib/planilha'
import { Aviso, Bloco, Campo, Pagina, useAcao } from './campos'

/** O Excel brasileiro costuma salvar em Windows-1252; lido como UTF-8, os acentos quebram. */
const decodificar = (b: ArrayBuffer) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return new TextDecoder('windows-1252').decode(b) } }

export function Importar({ slug }: { slug: string }) {
  const [texto, setTexto] = useState('')
  const [pronto, setPronto] = useState<{ novos: number; atualizados: number } | null>(null)
  const [erro, setErro] = useState('')
  const { indo, recado, executar } = useAcao()
  const r = useMemo(() => (texto.trim() ? lerProdutos(texto) : null), [texto])
  async function abrir(f?: File) {
    if (!f) return
    setPronto(null)
    if (/\.xlsx?$/i.test(f.name)) return setErro('No Excel, use Salvar como e escolha CSV. Ou copie as células e cole no campo abaixo.')
    setErro(''); setTexto(decodificar(await f.arrayBuffer()))
  }
  return (
    <Pagina titulo="Importar produtos" acoes={<Link href={`/painel/${slug}/catalogo`} className="inline-flex min-h-11 items-center gap-2 font-semibold"><Icone nome="voltar" />Voltar</Link>}>
      {pronto && <p role="status" className="mb-4 rounded-loja bg-[var(--via-verde)] p-4 font-semibold">{pronto.novos} {pronto.novos === 1 ? 'produto criado' : 'produtos criados'} e {pronto.atualizados} {pronto.atualizados === 1 ? 'atualizado' : 'atualizados'}. Agora coloque as fotos no catálogo.</p>}
      <Bloco titulo="Planilha" descricao="Baixe o modelo, preencha no Excel ou no Google Planilhas e envie. Você também pode copiar as células e colar aqui.">
        <div className="flex flex-wrap gap-2"><a className="botao-linha" href={`data:text/csv;charset=utf-8,${encodeURIComponent(MODELO_CSV)}`} download="modelo-produtos.csv">Baixar modelo</a><label className="botao-linha focus-within:outline-3 focus-within:outline-primaria">Escolher arquivo CSV<input type="file" accept=".csv,.txt,.xlsx,.xls" className="sr-only" onChange={(e) => { void abrir(e.target.files?.[0]); e.target.value = '' }} /></label></div>
        {erro && <p role="alert" className="rounded-loja bg-[var(--via-rosa)] px-3 py-2 font-semibold">{erro}</p>}
        <Campo rotulo="Ou cole as células, com o cabeçalho" ajuda="Colunas: categoria, nome, descricao, preco, estoque, tamanho e cor. Repita o produto em várias linhas para cadastrar tamanhos e cores."><textarea className="campo min-h-36 font-mono text-sm" value={texto} onChange={(e) => { setTexto(e.target.value); setPronto(null) }} /></Campo>
      </Bloco>
      {r && !pronto && (
        <Bloco titulo="Conferência">
          {r.erros.length > 0 && <div className="rounded-loja bg-[var(--via-rosa)] p-3"><strong>{r.erros.length} {r.erros.length === 1 ? 'linha com erro, que não será importada' : 'linhas com erro, que não serão importadas'}</strong><ul className="mt-1 max-h-48 overflow-y-auto">{r.erros.map((e) => <li key={e.linha}>Linha {e.linha}: {e.texto}</li>)}</ul></div>}
          {r.linhas.length > 0 && <><p>{r.linhas.length} {r.linhas.length === 1 ? 'linha pronta' : 'linhas prontas'}. Produto com o mesmo nome na mesma categoria é atualizado, sem perder a foto.</p>
            <div className="max-h-80 overflow-auto"><table className="w-full text-left"><thead className="sticky top-0 bg-papel text-sm text-tinta2"><tr><th className="py-2 pr-4 font-normal">Categoria</th><th className="py-2 pr-4 font-normal">Produto</th><th className="py-2 pr-4 font-normal">Opção</th><th className="py-2 pr-4 font-normal">Preço</th><th className="py-2 font-normal">Estoque</th></tr></thead><tbody className="divide-y divide-linha">{r.linhas.slice(0, 200).map((l, i) => <tr key={i}><td className="py-2 pr-4">{l.categoria}</td><td className="py-2 pr-4 font-semibold">{l.nome}</td><td className="py-2 pr-4">{l.variacao && Object.values(l.variacao).join(', ')}</td><td className="whitespace-nowrap py-2 pr-4">{reais(l.preco)}</td><td className="py-2">{l.estoque ?? ''}</td></tr>)}</tbody></table></div>
            <div className="flex flex-wrap items-center gap-3"><button type="button" className="botao-cheio" disabled={indo} onClick={() => executar(() => importar(slug, texto), '', (d) => { setPronto(d); setTexto('') })}>{indo ? 'Importando' : 'Importar'}</button><Aviso recado={recado} /></div></>}
        </Bloco>
      )}
    </Pagina>
  )
}
