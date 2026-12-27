'use client'
import { AnimatePresence, motion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { enviarPedido } from '@/app/[loja]/acoes'
import { Folha } from '@/components/ui/Folha'
import { Icone, type NomeIcone } from '@/components/ui/Icone'
import { Preco } from '@/components/ui/NumeroAnimado'
import { centavos, reais } from '@/lib/dinheiro'
import { caminhoLoja } from '@/lib/links'
import { digitos, mostrarCep, mostrarTelefone, telefoneBr } from '@/lib/texto'
import { type Endereco, type LojaPublica, type Metodo, NOME_METODO } from '@/lib/tipos'
import { enderecoTexto, pagamentoTexto } from '@/lib/whatsapp'
import { CampoCupom, Incentivo, ItensDaSacola, Resumo } from './ConteudoSacola'
import { type Cliente, ENDERECO_VAZIO, gravarLocal, lerLocal, type Sacola } from './estado'

const ETAPAS = ['Sacola', 'Seus dados', 'Pagamento', 'Revisão'] as const
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
const DICA_METODO: Record<Metodo, Record<'entrega' | 'retirada', string>> = {
  dinheiro: { entrega: 'Pague ao receber', retirada: 'Pague na loja' }, debito: { entrega: 'Na maquininha, ao receber', retirada: 'Na maquininha da loja' },
  credito: { entrega: 'Na maquininha, ao receber', retirada: 'Na maquininha da loja' }, pix: { entrega: 'O código aparece ao confirmar', retirada: 'O código aparece ao confirmar' },
}
type Props = { aberto: boolean; etapaInicial: number; aoFechar: () => void; sacola: Sacola; loja: LojaPublica; conta: { nome: string; telefone: string; enderecos: Endereco[] } | null }

export function Checkout({ aberto, etapaInicial, aoFechar, sacola, loja, conta }: Props) {
  const router = useRouter()
  const [etapa, setEtapa] = useState(0)
  const [lado, setLado] = useState(1)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [lembrar, setLembrar] = useState(true)
  const [metodo, setMetodo] = useState<Metodo | null>(null)
  const [parcelas, setParcelas] = useState(1)
  const [troco, setTroco] = useState<{ precisa: boolean; valor: string }>({ precisa: false, valor: '' })
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState('')
  const [mudou, setMudou] = useState<{ total: number; antes: number } | null>(null)
  const [indo, setIndo] = useState(false)
  const chave = useRef('')
  const rolagem = useRef<HTMLDivElement>(null)
  const { calculo: c, area, endereco, setEndereco, tipo, setTipo } = sacola
  const memoria = `cliente:${loja.slug}`

  // Só na abertura da página: uma atualização da conta não pode apagar o que a pessoa já digitou.
  const preenchido = useRef(false)
  useEffect(() => {
    if (preenchido.current) return
    preenchido.current = true
    const salvo = lerLocal<Cliente | null>(memoria, null)
    setNome(salvo?.nome ?? conta?.nome ?? '')
    setTelefone(mostrarTelefone(salvo?.telefone ?? conta?.telefone ?? ''))
    setEndereco(salvo?.endereco ?? conta?.enderecos[0] ?? ENDERECO_VAZIO)
  }, [memoria, conta, setEndereco])
  useEffect(() => { if (aberto) { setEtapa(etapaInicial); setErro(''); setMudou(null) } }, [aberto, etapaInicial])
  // Mudar qualquer coisa no pedido gera outra chave; repetir o mesmo envio reaproveita a atual.
  const conteudo = JSON.stringify([sacola.itens, sacola.cupom?.id, tipo, endereco, metodo, parcelas, troco, nome, telefone, observacao])
  useEffect(() => { chave.current = crypto.randomUUID() }, [conteudo])

  const opcao = c.pagamentos.find((p) => p.metodo === metodo)
  useEffect(() => { if (opcao && !opcao.liberado) setMetodo(null); if (opcao && parcelas > opcao.parcelas) setParcelas(1) }, [opcao, parcelas])

  const enderecoCompleto = !!(endereco.rua.trim() && endereco.numero.trim() && endereco.bairro.trim() && endereco.cidade.trim() && endereco.uf)
  const abaixoDoMinimo = tipo === 'entrega' && area && c.subtotal < area.minimo ? area.minimo - c.subtotal : 0
  const trocoPara = metodo === 'dinheiro' && troco.precisa ? centavos(troco.valor) : null

  function ir(n: number) { setLado(n > etapa ? 1 : -1); setErro(''); setEtapa(n); rolagem.current?.scrollTo({ top: 0 }) }
  function problema(): string | null {
    if (etapa === 0) return sacola.podePedir ? null : loja.pausada ? 'A loja pausou os pedidos por alguns instantes.' : `A loja está fechada. ${sacola.situacao.texto}.`
    if (etapa === 1) {
      if (nome.trim().length < 2) return 'Informe seu nome.'
      if (!telefoneBr(telefone)) return 'Informe seu WhatsApp com DDD.'
      if (tipo === 'entrega') {
        if (!enderecoCompleto) return 'Complete o endereço de entrega.'
        if (!area) return 'A loja não entrega neste endereço.'
        if (abaixoDoMinimo) return `Faltam ${reais(abaixoDoMinimo)} para o pedido mínimo de ${area.nome}.`
      }
    }
    if (etapa === 2) {
      if (!metodo) return 'Escolha como vai pagar.'
      if (metodo === 'dinheiro' && troco.precisa && (trocoPara == null || trocoPara < c.total)) return `Informe um valor para troco a partir de ${reais(c.total)}.`
    }
    return null
  }
  async function avancar() {
    const p = problema()
    if (p) return setErro(p)
    if (etapa < 3) return ir(etapa + 1)
    setIndo(true); setErro(''); setMudou(null)
    const r = await enviarPedido(loja.slug, {
      chave: chave.current, cupom: sacola.cupom?.codigo ?? null, tipo, nome, telefone, endereco: tipo === 'entrega' ? endereco : null, metodo: metodo!, parcelas, trocoPara, observacao, totalVisto: c.total,
      itens: sacola.itens.map((i) => ({ produtoId: i.produtoId, variacaoId: i.variacaoId, quantidade: i.quantidade, observacao: i.observacao, adicionais: Object.entries(i.adicionais).map(([id, quantidade]) => ({ id, quantidade })) })),
    }).catch(() => ({ ok: false as const, erro: 'Sem conexão. Seu pedido não foi enviado: tente de novo.', mudou: undefined }))
    if (r.ok) {
      gravarLocal(memoria, lembrar ? { nome, telefone: telefoneBr(telefone), endereco } : null)
      sacola.esvaziar()
      router.push(caminhoLoja(loja.slug, `/pedido/${r.token}?novo=1`))
      return
    }
    setIndo(false); setErro(r.erro)
    if (r.mudou) setMudou(r.mudou)
    router.refresh()
  }

  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo={ETAPAS[etapa]}>
      <ol className="flex shrink-0 gap-1.5 px-4 pt-3" aria-label="Etapas do pedido">
        {ETAPAS.map((t, i) => (
          <li key={t} className="flex-1" aria-current={i === etapa ? 'step' : undefined}>
            <button type="button" disabled={i >= etapa || indo} onClick={() => ir(i)} className="block w-full py-1.5 text-left disabled:cursor-default">
              <span className="block h-1.5 overflow-hidden rounded-full bg-linha"><motion.span className="block h-full origin-left bg-primaria" initial={false} animate={{ scaleX: i <= etapa ? 1 : 0 }} transition={{ duration: 0.3 }} /></span>
              <span className="sr-only">{t}</span>
            </button>
          </li>
        ))}
      </ol>
      <div ref={rolagem} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <AnimatePresence mode="wait" initial={false} custom={lado}>
          <motion.div key={etapa} custom={lado} className="space-y-5 px-4 pb-6 pt-3"
            variants={{ entra: (d: number) => ({ x: d * 60, opacity: 0 }), centro: { x: 0, opacity: 1 }, sai: (d: number) => ({ x: d * -60, opacity: 0 }) }} initial="entra" animate="centro" exit="sai" transition={{ duration: 0.18 }}>
            {etapa === 0 && <>
              {sacola.removidos > 0 && <Nota>{sacola.removidos === 1 ? 'Um item saiu da sacola porque não está mais disponível.' : `${sacola.removidos} itens saíram da sacola porque não estão mais disponíveis.`}</Nota>}
              <ItensDaSacola sacola={sacola} loja={loja} />
              {sacola.linhas.length > 0 && <><Incentivo sacola={sacola} /><CampoCupom sacola={sacola} slug={loja.slug} telefone={telefone} /><Resumo sacola={sacola} /></>}
            </>}

            {etapa === 1 && <>
              {loja.entregaAtiva && loja.retiradaAtiva && (
                <div role="radiogroup" aria-label="Como quer receber" className="grid grid-cols-2 gap-2">
                  {([['entrega', 'Receber em casa', 'moto'], ['retirada', 'Retirar na loja', 'loja']] as [typeof tipo, string, NomeIcone][]).map(([v, t, icone]) => (
                    <button key={v} type="button" role="radio" aria-checked={tipo === v} onClick={() => { setTipo(v); setErro('') }} className={`flex min-h-20 flex-col items-start justify-between rounded-loja border-2 p-3 text-left font-semibold ${tipo === v ? 'border-primaria bg-papel' : 'border-linha'}`}><Icone nome={icone} />{t}</button>
                  ))}
                </div>
              )}
              <Campo rotulo="Seu nome"><input className="campo" autoComplete="name" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} /></Campo>
              <Campo rotulo="Seu WhatsApp" dica="A loja usa este número para falar sobre o pedido."><input className="campo" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(51) 90000-0000" value={telefone} onChange={(e) => setTelefone(mostrarTelefone(digitos(e.target.value).slice(0, 11)))} /></Campo>
              {tipo === 'entrega' ? <FormEndereco e={endereco} mudar={setEndereco} areas={sacola} completo={enderecoCompleto} abaixo={abaixoDoMinimo} retirada={loja.retiradaAtiva} /> : (
                <div className="flex gap-3 rounded-loja bg-papel p-4"><Icone nome="mapa" /><p><strong className="block">Retire em</strong>{[loja.empresa.endereco, loja.empresa.cidade].filter(Boolean).join(', ') || 'Endereço combinado pelo WhatsApp'}</p></div>
              )}
              <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--primaria)]" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />Lembrar meus dados neste aparelho</label>
            </>}

            {etapa === 2 && <>
              <div role="radiogroup" aria-label="Forma de pagamento" className="space-y-2">
                {c.pagamentos.map((p) => (
                  <div key={p.metodo} className={`rounded-loja border-2 ${metodo === p.metodo ? 'border-primaria bg-papel' : 'border-linha'} ${p.liberado ? '' : 'opacity-65'}`}>
                    <button type="button" role="radio" aria-checked={metodo === p.metodo} disabled={!p.liberado} onClick={() => { setMetodo(p.metodo); setErro('') }} className="flex w-full items-center gap-3 p-3.5 text-left">
                      <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${metodo === p.metodo ? 'border-primaria' : 'border-tinta2'}`}>{metodo === p.metodo && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="size-2.5 rounded-full bg-primaria" />}</span>
                      <span className="flex-1"><strong className="block">{NOME_METODO[p.metodo]}{p.parcelas > 1 && ` em até ${p.parcelas}x`}</strong><span className="text-sm text-tinta2">{p.dica ?? DICA_METODO[p.metodo][tipo]}</span></span>
                    </button>
                    {metodo === 'credito' && p.metodo === 'credito' && p.parcelas > 1 && (
                      <div className="border-t border-linha p-3.5"><label className="rotulo" htmlFor="parcelas">Parcelas</label>
                        <select id="parcelas" className="campo" value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>{Array.from({ length: p.parcelas }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? `À vista, ${reais(c.total)}` : `${n}x de ${reais(Math.ceil(c.total / n))}`}</option>)}</select>
                      </div>
                    )}
                    {metodo === 'dinheiro' && p.metodo === 'dinheiro' && (
                      <div className="space-y-3 border-t border-linha p-3.5">
                        <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--primaria)]" checked={troco.precisa} onChange={(e) => setTroco({ ...troco, precisa: e.target.checked })} />Preciso de troco</label>
                        {troco.precisa && <Campo rotulo="Troco para quanto?"><input className="campo" inputMode="decimal" placeholder={reais(Math.ceil(c.total / 5000) * 5000)} value={troco.valor} onChange={(e) => setTroco({ precisa: true, valor: e.target.value })} /></Campo>}
                      </div>
                    )}
                  </div>
                ))}
                {!c.pagamentos.length && <Nota>A loja ainda não cadastrou formas de pagamento para {tipo === 'entrega' ? 'entrega' : 'retirada'}.</Nota>}
              </div>
              <Campo rotulo="Recado para a loja (opcional)"><textarea className="campo min-h-20" maxLength={300} value={observacao} onChange={(e) => setObservacao(e.target.value)} /></Campo>
            </>}

            {etapa === 3 && metodo && <>
              {mudou && <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} role="alert" className="rounded-loja border-2 border-primaria bg-papel p-4"><strong className="block">O valor do pedido mudou</strong>Era <s>{reais(mudou.antes)}</s> e agora é <strong>{reais(mudou.total)}</strong>. Confira abaixo e confirme se estiver de acordo.</motion.div>}
              <div className="space-y-3 rounded-loja bg-papel p-4">
                <Item icone="usuario" titulo={nome} editar={() => ir(1)}>{telefone}</Item>
                <Item icone={tipo === 'entrega' ? 'mapa' : 'loja'} titulo={tipo === 'entrega' ? (area?.envio ? 'Envio' : 'Entrega') : 'Retirada na loja'} editar={() => ir(1)}>{tipo === 'entrega' ? <>{enderecoTexto(endereco)}{area?.prazo && <span className="block">Prazo: {area.prazo}</span>}</> : loja.empresa.endereco}</Item>
                <Item icone="sacola" titulo="Pagamento" editar={() => ir(2)}>{pagamentoTexto({ metodo, parcelas, trocoPara })}</Item>
              </div>
              <ul className="space-y-1.5">{sacola.linhas.map((l, n) => <li key={l.item.uid} className="flex justify-between gap-4"><span>{l.item.quantidade}x {l.produto.nome}{l.variacao && ` (${Object.values(l.variacao.opcoes).join(', ')})`}</span><span className="tabular-nums">{reais(c.linhas[n].total)}</span></li>)}</ul>
              <div className="border-t border-dashed border-linha pt-4"><Resumo sacola={sacola} /></div>
              <p className="text-sm text-tinta2">Ao confirmar, seu pedido é registrado na loja. Depois, envie a mensagem pronta pelo WhatsApp. <a className="underline" href={caminhoLoja(loja.slug, '/politicas')} target="_blank">Trocas e privacidade</a></p>
            </>}
          </motion.div>
        </AnimatePresence>
      </div>
      {sacola.linhas.length > 0 && (
        <footer className="shrink-0 border-t border-linha bg-papel px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3">
          {erro && <p role="alert" className="mb-2 font-semibold text-destaque">{erro}</p>}
          <div className="flex gap-2">
            {etapa > 0 && <button type="button" className="botao-linha px-3" aria-label="Voltar" disabled={indo} onClick={() => ir(etapa - 1)}><Icone nome="voltar" /></button>}
            <button type="button" className="botao-cheio min-h-12 flex-1 justify-between" disabled={indo} onClick={avancar}>
              <span>{indo ? 'Enviando' : etapa === 3 ? 'Confirmar pedido' : 'Continuar'}</span><Preco valor={c.total} />
            </button>
          </div>
        </footer>
      )}
    </Folha>
  )
}

const Nota = ({ children }: { children: React.ReactNode }) => <p className="flex gap-2.5 rounded-loja bg-suave px-3.5 py-3"><Icone nome="alerta" />{children}</p>
function Campo({ rotulo, dica, children, className }: { rotulo: string; dica?: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className ?? ''}`}><span className="rotulo">{rotulo}</span>{children}{dica && <span className="mt-1 block text-sm text-tinta2">{dica}</span>}</label>
}
function Item({ icone, titulo, editar, children }: { icone: NomeIcone; titulo: string; editar: () => void; children: React.ReactNode }) {
  return <div className="flex gap-3"><Icone nome={icone} /><div className="min-w-0 flex-1"><strong className="block">{titulo}</strong><span className="text-tinta2">{children}</span></div><button type="button" className="min-h-8 self-start text-sm font-semibold underline" onClick={editar} aria-label={`Alterar ${titulo}`}>Alterar</button></div>
}

function FormEndereco({ e, mudar, areas, completo, abaixo, retirada }: { e: Endereco; mudar: (e: Endereco) => void; areas: Sacola; completo: boolean; abaixo: number; retirada: boolean }) {
  const [busca, setBusca] = useState<'' | 'indo' | 'falhou'>('')
  const [aberto, setAberto] = useState(!!e.rua)
  const numero = useRef<HTMLInputElement>(null)
  const atual = useRef(e)
  atual.current = e
  const c = (campo: keyof Endereco) => ({ value: e[campo], onChange: (x: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => mudar({ ...e, [campo]: x.target.value }) })
  async function mudarCep(v: string) {
    const cep = digitos(v).slice(0, 8)
    mudar({ ...e, cep })
    if (cep.length !== 8) return
    setBusca('indo')
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(6000) }).then((x) => x.json())
      if (r.erro) throw new Error()
      mudar({ ...atual.current, cep, rua: r.logradouro || atual.current.rua, bairro: r.bairro || atual.current.bairro, cidade: r.localidade, uf: r.uf })
      setBusca('')
      setTimeout(() => numero.current?.focus(), 60)
    } catch { setBusca('falhou') }
    setAberto(true)
  }
  return (
    <div className="space-y-4">
      <Campo rotulo="CEP" dica={busca === 'indo' ? 'Buscando o endereço' : busca === 'falhou' ? 'Não encontramos este CEP. Preencha o endereço abaixo.' : undefined}>
        <input className="campo" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={mostrarCep(e.cep)} onChange={(x) => mudarCep(x.target.value)} />
      </Campo>
      {!aberto && <button type="button" className="font-semibold underline" onClick={() => setAberto(true)}>Não sei meu CEP</button>}
      {aberto && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-6 gap-3">
          <Campo rotulo="Rua" className="col-span-4"><input className="campo" autoComplete="address-line1" maxLength={120} {...c('rua')} /></Campo>
          <Campo rotulo="Número" className="col-span-2"><input ref={numero} className="campo" maxLength={20} {...c('numero')} /></Campo>
          <Campo rotulo="Complemento (opcional)" className="col-span-6"><input className="campo" autoComplete="address-line2" placeholder="Apartamento, bloco" maxLength={80} {...c('complemento')} /></Campo>
          <Campo rotulo="Bairro" className="col-span-6"><input className="campo" autoComplete="address-level3" maxLength={80} {...c('bairro')} /></Campo>
          <Campo rotulo="Cidade" className="col-span-4"><input className="campo" autoComplete="address-level2" maxLength={80} {...c('cidade')} /></Campo>
          <Campo rotulo="Estado" className="col-span-2"><select className="campo" autoComplete="address-level1" {...c('uf')}><option value="">UF</option>{UFS.map((u) => <option key={u}>{u}</option>)}</select></Campo>
          <Campo rotulo="Ponto de referência (opcional)" className="col-span-6"><input className="campo" maxLength={160} {...c('referencia')} /></Campo>
        </motion.div>
      )}
      {completo && (areas.area ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 rounded-loja bg-suave p-4"><Icone nome="moto" tam={24} />
          <p><strong className="block">{areas.area.taxa == null ? 'Envio a combinar com a loja' : areas.calculo.entrega?.valor === 0 ? 'Entrega grátis' : `${areas.area.envio ? 'Envio' : 'Entrega'} por ${reais(areas.area.taxa)}`}</strong>{areas.area.prazo && `Prazo: ${areas.area.prazo}`}{abaixo > 0 && <span className="block font-semibold text-destaque">Faltam {reais(abaixo)} para o pedido mínimo.</span>}</p>
        </motion.div>
      ) : <Nota>A loja não entrega neste endereço. Confira o bairro e a cidade{retirada ? ' ou escolha retirar na loja' : ''}.</Nota>)}
    </div>
  )
}
