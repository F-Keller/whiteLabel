'use client'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { conferirCupom } from '@/app/[loja]/acoes'
import { Icone } from '@/components/ui/Icone'
import { Preco } from '@/components/ui/NumeroAnimado'
import { reais } from '@/lib/dinheiro'
import { VOCABULARIO } from '@/lib/modelos'
import type { LojaPublica } from '@/lib/tipos'
import { limiteDe, type Sacola } from './estado'
import { foto } from './Produtos'

export function ItensDaSacola({ sacola, loja }: { sacola: Sacola; loja: LojaPublica }) {
  if (!sacola.linhas.length) return (
    <div className="grid place-items-center gap-2 px-6 py-12 text-center text-tinta2"><Icone nome="sacola" tam={36} /><p className="font-semibold text-tinta">Sua sacola está vazia</p><p>{VOCABULARIO[loja.segmento].vazia}</p></div>
  )
  return (
    <ul>
      <AnimatePresence initial={false}>
        {sacola.linhas.map(({ item, produto, variacao, adicionais }, n) => {
          const l = sacola.calculo.linhas[n]
          return (
            <motion.li key={item.uid} layout exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden border-b border-dashed border-linha last:border-0">
              <div className="flex gap-3 py-3.5">
                {produto.imagem && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={foto(produto.imagem, 200)} alt="" className="size-15 shrink-0 rounded-[calc(var(--cantos)*.7)] bg-suave object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{produto.nome}</p>
                  {variacao && <p className="text-sm text-tinta2">{Object.values(variacao.opcoes).join(', ')}</p>}
                  {adicionais.length > 0 && <p className="text-sm text-tinta2">+ {adicionais.map((a) => (a.quantidade > 1 ? `${a.quantidade}x ${a.nome}` : a.nome)).join(', ')}</p>}
                  {item.observacao && <p className="text-sm italic text-tinta2">{item.observacao}</p>}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="-ml-1 flex items-center">
                      <button type="button" className="grid size-10 place-items-center rounded-full" aria-label={item.quantidade === 1 ? `Remover ${produto.nome}` : `Diminuir ${produto.nome}`} onClick={() => sacola.mudarQuantidade(item.uid, item.quantidade - 1)}><Icone nome={item.quantidade === 1 ? 'lixo' : 'menos'} tam={18} /></button>
                      <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{item.quantidade}</span>
                      <button type="button" className="grid size-10 place-items-center rounded-full disabled:opacity-35" aria-label={`Aumentar ${produto.nome}`} disabled={item.quantidade >= limiteDe(produto, item.variacaoId)} onClick={() => sacola.mudarQuantidade(item.uid, item.quantidade + 1)}><Icone nome="mais" tam={18} /></button>
                    </div>
                    <span className="text-right"><Preco valor={l.total} className="font-semibold" />{l.promocao && <span className="block text-xs text-destaque">{l.promocao}</span>}</span>
                  </div>
                </div>
              </div>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

export function CampoCupom({ sacola, slug, telefone }: { sacola: Sacola; slug: string; telefone?: string }) {
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const c = sacola.calculo.cupom
  if (sacola.cupom && c) return (
    <div className={`flex items-start gap-3 rounded-loja px-3.5 py-3 ${c.aplicado ? 'bg-suave' : 'border border-dashed border-linha'}`}>
      <span className="mt-0.5 text-destaque"><Icone nome="cupom" /></span>
      <p className="flex-1"><strong>{c.codigo}</strong> {c.aplicado ? 'aplicado' : 'não aplicado'}{c.motivo && <span className="block text-sm text-tinta2">{c.motivo}</span>}</p>
      <button type="button" className="min-h-8 text-sm font-semibold underline" onClick={() => sacola.setCupom(null)}>Remover</button>
    </div>
  )
  async function aplicar(e: React.FormEvent) {
    e.preventDefault()
    if (!codigo.trim()) return
    setIndo(true); setErro('')
    const r = await conferirCupom(slug, codigo, telefone ?? '').catch(() => ({ erro: 'Sem conexão. Tente de novo.' }))
    setIndo(false)
    if ('erro' in r) return setErro(r.erro)
    sacola.setUsos(r.usos); sacola.setCupom(r.regra); setCodigo('')
  }
  return (
    <form onSubmit={aplicar}>
      <div className="flex gap-2">
        <input className="campo flex-1 uppercase placeholder:normal-case" aria-label="Cupom de desconto" placeholder="Cupom de desconto" value={codigo} maxLength={30} autoCapitalize="characters" autoComplete="off" onChange={(e) => { setCodigo(e.target.value); setErro('') }} />
        <button className="botao-linha" disabled={indo || !codigo.trim()}>{indo ? 'Conferindo' : 'Aplicar'}</button>
      </div>
      {erro && <p role="alert" className="mt-1.5 text-sm font-semibold text-destaque">{erro}</p>}
    </form>
  )
}

export function Resumo({ sacola }: { sacola: Sacola }) {
  const { calculo: c, tipo, area } = sacola
  const linha = 'flex justify-between gap-4'
  return (
    <dl className="space-y-1.5 tabular-nums">
      <div className={linha}><dt className="text-tinta2">Produtos</dt><dd>{reais(c.subtotal)}</dd></div>
      {c.descontos.map((d) => <div key={d.nome} className={`${linha} text-destaque`}><dt>{d.nome}</dt><dd>-{reais(d.valor)}</dd></div>)}
      {tipo === 'entrega' && <div className={linha}><dt className="text-tinta2">{area?.envio ? 'Envio' : 'Entrega'}{area && ` (${area.nome})`}</dt>
        <dd>{!c.entrega ? <span className="text-tinta2">informe o endereço</span> : c.entrega.gratis ? <>{c.entrega.original != null && <s className="mr-1.5 text-tinta2">{reais(c.entrega.original)}</s>}grátis</> : c.entrega.valor == null ? 'a combinar' : c.entrega.valor === 0 ? 'grátis' : reais(c.entrega.valor)}</dd></div>}
      <div className={`${linha} items-baseline pt-1.5 text-xl font-semibold`}><dt>Total</dt><dd><Preco valor={c.total} />{c.entrega?.valor === null && <span className="block text-right text-sm font-normal text-tinta2">+ envio a combinar</span>}</dd></div>
    </dl>
  )
}

/** Mostra o quanto falta para o próximo benefício, com a barra enchendo conforme a sacola cresce. */
export function Incentivo({ sacola }: { sacola: Sacola }) {
  const i = sacola.calculo.incentivos[0]
  if (!i || !sacola.linhas.length) return null
  const p = Math.min(0.97, sacola.calculo.produtos / (sacola.calculo.produtos + i.falta))
  return (
    <div className="rounded-loja bg-suave px-3.5 py-3">
      <p className="text-sm font-semibold">{i.texto}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-papel"><motion.div className="h-full origin-left rounded-full bg-primaria" initial={false} animate={{ scaleX: p }} transition={{ type: 'spring', stiffness: 180, damping: 26 }} /></div>
    </div>
  )
}
