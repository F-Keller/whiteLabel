'use client'
import { motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { Icone } from '@/components/ui/Icone'
import { Preco } from '@/components/ui/NumeroAnimado'
import { calcular } from '@/lib/calculo'
import { reais } from '@/lib/dinheiro'
import { VOCABULARIO } from '@/lib/modelos'
import type { Grupo, Produto, Regra, Segmento } from '@/lib/tipos'
import { detalhar, type ItemSacola, limiteDe, type Sacola } from './estado'
import { foto, ValorProduto } from './Produtos'

type Props = { p: Produto; segmento: Segmento; regras: Regra[]; sacola: Sacola; aoAdicionar: (i: Omit<ItemSacola, 'uid'>, origem: DOMRect | null) => void }

export function FolhaProduto({ p, segmento, regras, sacola, aoAdicionar }: Props) {
  const voc = VOCABULARIO[segmento]
  const livres = p.variacoes.filter((v) => !v.esgotado)
  // Com uma opção só, ela já vem marcada.
  const [opcoes, setOpcoes] = useState<Record<string, string>>(() => Object.fromEntries(p.eixos.filter((e) => new Set(livres.map((v) => v.opcoes[e.nome])).size === 1).map((e) => [e.nome, livres[0].opcoes[e.nome]])))
  const [adicionais, setAdicionais] = useState<Record<string, number>>({})
  const [observacao, setObservacao] = useState('')
  const [quantidade, setQuantidade] = useState(1)
  const [falta, setFalta] = useState<string | null>(null)
  const imagem = useRef<HTMLImageElement>(null)
  const corpo = useRef<HTMLDivElement>(null)

  const variacao = p.variacoes.find((v) => p.eixos.every((e) => v.opcoes[e.nome] === opcoes[e.nome])) ?? null
  const jaNaSacola = sacola.itens.filter((i) => i.produtoId === p.id && i.variacaoId === (variacao?.id ?? null)).reduce((s, i) => s + i.quantidade, 0)
  const teto = p.variacoes.length && !variacao ? 99 : limiteDe(p, variacao?.id ?? null)
  const disponivel = Math.max(0, teto - jaNaSacola)
  const { preco, extra } = detalhar(p, { variacaoId: variacao?.id ?? null, adicionais })
  const linha = useMemo(() => calcular({ itens: [{ produtoId: p.id, categoriaId: p.categoriaId, preco, adicionais: extra, quantidade }], regras, metodos: { dinheiro: true, debito: true, credito: true, pix: true }, momento: sacola.momento }).linhas[0], [p, preco, extra, quantidade, regras, sacola.momento])

  const combina = (eixo: string, valor: string) => livres.some((v) => v.opcoes[eixo] === valor && p.eixos.every((e) => e.nome === eixo || !opcoes[e.nome] || v.opcoes[e.nome] === opcoes[e.nome]))
  const existe = (eixo: string, valor: string) => livres.some((v) => v.opcoes[eixo] === valor)
  function escolher(eixo: string, valor: string) {
    setFalta(null)
    // Se a nova escolha não existe com as outras já feitas, elas são desmarcadas.
    setOpcoes((o) => (combina(eixo, valor) ? { ...o, [eixo]: valor } : { [eixo]: valor }))
    setQuantidade(1)
  }
  const total = (g: Grupo) => g.itens.reduce((s, i) => s + (adicionais[i.id] ?? 0), 0)
  function mudarAdicional(g: Grupo, id: string, n: number) {
    setFalta(null)
    setAdicionais((a) => {
      const novo = { ...a }
      if (g.maximo === 1) for (const i of g.itens) delete novo[i.id]
      if (n > 0) novo[id] = n
      else delete novo[id]
      return novo
    })
  }
  function confirmar() {
    const alvo = p.eixos.find((e) => !opcoes[e.nome])?.nome ?? p.grupos.find((g) => total(g) < g.minimo)?.nome
    if (alvo) {
      setFalta(alvo)
      corpo.current?.querySelector(`[data-escolha="${CSS.escape(alvo)}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    aoAdicionar({ produtoId: p.id, variacaoId: variacao?.id ?? null, adicionais, observacao: observacao.trim(), quantidade }, imagem.current?.getBoundingClientRect() ?? null)
  }

  const cabecalho = (nome: string, dica: string) => (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h3 className="text-lg font-semibold">{nome}</h3>
      <motion.span key={String(falta === nome)} animate={falta === nome ? { x: [0, -6, 6, -4, 4, 0] } : {}} transition={{ duration: 0.35 }} className={`text-sm ${falta === nome ? 'font-semibold text-destaque' : 'text-tinta2'}`} role={falta === nome ? 'alert' : undefined}>{falta === nome ? 'Faltou escolher aqui' : dica}</motion.span>
    </div>
  )

  return (
    <>
      <div ref={corpo} className="min-h-0 flex-1 overflow-y-auto overscroll-contain md:grid md:grid-cols-2 md:overflow-hidden">
        {p.imagem ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={imagem} src={foto(p.imagem, 900)} alt={p.nome} className={`w-full bg-suave object-cover md:h-full ${segmento === 'moda' ? 'aspect-4/5 max-h-[58dvh] md:max-h-none' : 'aspect-4/3 md:aspect-auto'}`} />
        ) : <div className="h-14 md:h-full md:bg-suave" />}
        <div className="space-y-6 px-5 pb-6 pt-5 md:overflow-y-auto md:pt-14">
          <header>
            <h2 className="font-titulo text-3xl leading-[1.05]">{p.nome}</h2>
            <p className="mt-2 max-w-prose text-tinta2">{p.descricao}</p>
            <div className="mt-3 text-xl"><ValorProduto p={variacao?.preco != null ? { ...p, preco: variacao.preco, variacoes: [] } : p} regras={regras} momento={sacola.momento} animado /></div>
          </header>
          {p.eixos.map((e) => (
            <section key={e.nome} data-escolha={e.nome}>
              {cabecalho(e.nome, opcoes[e.nome] ?? 'Escolha um')}
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={e.nome}>
                {e.valores.map((v) => {
                  const ativo = opcoes[e.nome] === v
                  return (
                    <button key={v} type="button" role="radio" aria-checked={ativo} disabled={!existe(e.nome, v)} onClick={() => escolher(e.nome, v)}
                      className={`relative min-h-11 min-w-12 rounded-loja border px-4 font-semibold transition-colors ${ativo ? 'border-primaria bg-primaria text-sobre' : combina(e.nome, v) ? 'border-linha bg-papel' : 'border-dashed border-linha text-tinta2'} disabled:line-through disabled:opacity-50`}>
                      {v}{!existe(e.nome, v) && <span className="sr-only"> esgotado</span>}
                    </button>
                  )
                })}
              </div>
              {variacao?.estoque != null && variacao.estoque <= 3 && e === p.eixos.at(-1) && <p className="mt-2 text-sm font-semibold text-destaque">{variacao.estoque === 1 ? 'Última peça' : `Últimas ${variacao.estoque} peças`}</p>}
            </section>
          ))}
          {p.grupos.map((g) => (
            <section key={g.id} data-escolha={g.nome}>
              {cabecalho(g.nome, g.minimo > 0 ? (g.minimo === g.maximo ? `Escolha ${g.minimo}` : `De ${g.minimo} a ${g.maximo}`) : g.maximo === 1 ? 'Opcional' : `Até ${g.maximo}`)}
              <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">
                {g.itens.map((a) => {
                  const n = adicionais[a.id] ?? 0
                  const cheio = total(g) >= g.maximo && g.maximo > 1
                  return (
                    <li key={a.id} className={`flex min-h-13 items-center gap-3 px-3.5 py-1.5 ${a.esgotado ? 'opacity-50' : ''}`}>
                      <span className="flex-1">{a.nome}{a.esgotado && ' (esgotado)'}</span>
                      {a.preco > 0 && <span className="text-sm text-tinta2 tabular-nums">+ {reais(a.preco)}</span>}
                      {n > 0 && <><Redondo nome="menos" rotulo={`Tirar ${a.nome}`} onClick={() => mudarAdicional(g, a.id, n - 1)} /><span className="w-4 text-center font-semibold tabular-nums" aria-live="polite">{n}</span></>}
                      {(g.maximo > 1 || n === 0) && <Redondo nome="mais" cheio rotulo={`Adicionar ${a.nome}`} disabled={cheio || a.esgotado} onClick={() => mudarAdicional(g, a.id, n + 1)} />}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          {p.permiteObs && (
            <label className="block"><span className="mb-2 block text-lg font-semibold">Alguma observação?</span>
              <textarea className="campo min-h-20" maxLength={200} placeholder={voc.observacao} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
            </label>
          )}
        </div>
      </div>
      <footer className="flex shrink-0 items-center gap-3 border-t border-linha bg-papel px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3">
        {!p.esgotado && <div className="flex items-center rounded-loja border border-linha">
          <button type="button" className="grid size-11 place-items-center disabled:opacity-35" aria-label="Diminuir quantidade" disabled={quantidade <= 1} onClick={() => setQuantidade((q) => q - 1)}><Icone nome="menos" /></button>
          <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{quantidade}</span>
          <button type="button" className="grid size-11 place-items-center disabled:opacity-35" aria-label="Aumentar quantidade" disabled={quantidade >= disponivel} onClick={() => setQuantidade((q) => q + 1)}><Icone nome="mais" /></button>
        </div>}
        <button type="button" className="botao-cheio min-h-12 flex-1 justify-between" disabled={p.esgotado || disponivel < 1} onClick={confirmar}>
          {p.esgotado ? <span className="mx-auto">Esgotado</span> : disponivel < 1 ? <span className="mx-auto">Todo o estoque já está na sacola</span> : <><span>{voc.adicionar}</span><Preco valor={linha.total} /></>}
        </button>
      </footer>
    </>
  )
}
function Redondo({ nome, rotulo, cheio, ...r }: { nome: 'mais' | 'menos'; rotulo: string; cheio?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={rotulo} {...r} className={`grid size-9 place-items-center rounded-full transition-transform active:scale-90 disabled:opacity-35 ${cheio ? 'bg-primaria text-sobre' : 'border border-linha'}`}><Icone nome={nome} tam={18} /></button>
}
