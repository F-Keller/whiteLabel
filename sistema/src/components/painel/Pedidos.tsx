'use client'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { ajustar, bloquear, buscarEncerrados, mudarPedido } from '@/app/painel/[slug]/acoes'
import { Copiar } from '@/components/ui/Copiar'
import { Folha } from '@/components/ui/Folha'
import { Icone, IconeWhatsapp } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import type { Mudanca, Pedido } from '@/lib/pedidos'
import { anterior, botao, caminho, encerrado, proximo, rotulo, SEM_VENDA, type Status } from '@/lib/status'
import { mostrarTelefone } from '@/lib/texto'
import { NOME_METODO } from '@/lib/tipos'
import { enderecoTexto, linkWhatsapp, pagamentoTexto } from '@/lib/whatsapp'
import { Aviso, Campo, Confirmar, diaHora, horaLocal, useAcao } from './campos'
import { useCentral } from './Central'
import { Comanda } from './Comanda'

const COLUNAS: { id: string; nome: string; curto: string; via: string; status: Status[]; vazia: string }[] = [
  { id: 'novos', nome: 'Novos', curto: 'Novos', via: 'amarela', status: ['recebido'], vazia: 'Quando um pedido chegar, ele aparece aqui sozinho.' },
  { id: 'preparo', nome: 'Em preparo', curto: 'Preparo', via: 'azul', status: ['aceito', 'preparando'], vazia: 'Nada em preparo.' },
  { id: 'saida', nome: 'Prontos e a caminho', curto: 'Saída', via: 'verde', status: ['pronto', 'saiu', 'enviado'], vazia: 'Nada a caminho.' },
]
const viaDe = (s: Status) => COLUNAS.find((c) => c.status.includes(s))?.via ?? 'cinza'

function useAgora() {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 20_000); return () => clearInterval(t) }, [])
  return agora
}
const ha = (iso: string, agora: number) => {
  const m = Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60_000))
  return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} d`
}

export function Pedidos({ falta }: { falta: { texto: string; href: string }[] }) {
  const c = useCentral()
  const agora = useAgora()
  const [aba, setAba] = useState<string>('novos')
  const [aberto, setAberto] = useState<string | null>(null)
  const [encerrados, setEncerrados] = useState<Pedido[]>([])
  const [busca, setBusca] = useState('')
  const [imprimindo, setImprimindo] = useState<{ p: Pedido; largura: 58 | 80 } | null>(null)
  const { indo, recado, executar } = useAcao()
  const [buscando, iniciar] = useTransition()
  const verEncerrados = aba === 'encerrados'
  const pedido = c.pedidos.find((p) => p.id === aberto) ?? encerrados.find((p) => p.id === aberto) ?? null

  const carregar = useCallback((termo: string) => iniciar(async () => { const r = await buscarEncerrados(c.loja.slug, termo).catch(() => null); if (r?.ok) setEncerrados(r.dados) }), [c.loja.slug])
  useEffect(() => { if (!verEncerrados) return; const t = setTimeout(() => carregar(busca), busca ? 300 : 0); return () => clearTimeout(t) }, [verEncerrados, busca, carregar])

  const mudar = (p: Pedido, m: Mudanca, fechar = false) => executar(() => mudarPedido(c.loja.slug, p.id, m), '', () => { void c.atualizar(); if (verEncerrados || encerrado(p.status)) carregar(busca); if (fechar) setAberto(null) })
  const fecharImpressao = useCallback(() => setImprimindo(null), [])

  return (
    <div>
      <header className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-3xl font-bold tracking-tight">Pedidos</h1>
        <button type="button" onClick={c.alternarSom} aria-pressed={c.som} className={`botao ${c.som ? 'border border-linha bg-papel' : 'bg-[var(--via-amarela)]'}`}><Icone nome={c.som ? 'som' : 'mudo'} />{c.som ? 'Som ligado' : 'Ativar som'}</button>
        {!c.loja.leitura && <button type="button" onClick={() => c.pausar(!c.pausada)} aria-pressed={c.pausada} className="botao-linha"><Icone nome={c.pausada ? 'tocar' : 'pausa'} /><span className={c.pausada ? '' : 'sr-only sm:not-sr-only'}>{c.pausada ? 'Voltar a receber' : 'Pausar'}</span></button>}
      </header>
      {c.pausada && <p className="mb-4 rounded-loja bg-[var(--via-rosa)] px-4 py-3 font-semibold">Pedidos pausados. Os clientes veem o cardápio, mas não conseguem finalizar.</p>}
      {falta.length > 0 && (
        <section className="mb-5 rounded-loja bg-[var(--via-azul)] p-4"><h2 className="font-bold">Falta pouco para a loja ficar pronta</h2><ul className="mt-2 flex flex-wrap gap-2">{falta.map((f) => <li key={f.href}><a href={f.href} className="botao bg-papel">{f.texto}</a></li>)}</ul></section>
      )}
      {!aberto && <div className="mb-3 empty:hidden"><Aviso recado={recado} /></div>}

      <div role="tablist" aria-label="Situação" className="mb-4 grid grid-cols-[1fr_1fr_1fr_1.2fr] gap-1 rounded-loja bg-papel p-1 lg:inline-grid lg:grid-cols-2">
        {[...COLUNAS.map((x) => ({ id: x.id, nome: x.curto, n: c.pedidos.filter((p) => x.status.includes(p.status)).length })), { id: 'encerrados', nome: 'Encerrados', n: 0 }].map((x, i) => {
          const ligada = aba === x.id || (i === 0 && !verEncerrados)
          return <button key={x.id} type="button" role="tab" aria-selected={aba === x.id} onClick={() => setAba(x.id)} className={`min-h-11 rounded-[7px] px-1 text-sm font-semibold sm:px-4 sm:text-base ${aba === x.id ? 'bg-suave text-destaque' : 'text-tinta2'} ${i === 1 || i === 2 ? 'lg:hidden' : ''} ${i === 0 && ligada ? 'lg:bg-suave lg:text-destaque' : ''}`}><span className={i === 0 ? 'lg:hidden' : ''}>{x.nome}{x.n > 0 && ` ${x.n}`}</span>{i === 0 && <span className="hidden lg:inline">Abertos {c.pedidos.length || ''}</span>}</button>
        })}
      </div>

      {verEncerrados ? (
        <section>
          <label className="mb-3 block max-w-md"><span className="sr-only">Buscar pedido</span><input type="search" className="campo" placeholder="Código, nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
          <ul className={`divide-y divide-linha overflow-hidden rounded-loja bg-papel transition-opacity ${buscando ? 'opacity-60' : ''}`}>
            {encerrados.map((p) => <li key={p.id}><button type="button" onClick={() => setAberto(p.id)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 px-4 py-3 text-left hover:bg-fundo"><strong className="text-lg tracking-wide">{p.codigo}</strong><span className="min-w-0"><span className="block truncate">{p.clienteNome}</span><span className="block text-sm text-tinta2">{rotulo(p.status, p.tipo, c.loja.segmento)} em {diaHora(p.atualizadoEm, c.loja.fuso)}</span></span><span className={`tabular-nums ${SEM_VENDA.includes(p.status) ? 'text-tinta2 line-through' : 'font-semibold'}`}>{reais(p.total)}</span></button></li>)}
            {!encerrados.length && <li className="p-6 text-tinta2">{buscando ? 'Buscando' : busca ? 'Nenhum pedido encontrado.' : 'Os pedidos entregues e cancelados ficam aqui.'}</li>}
          </ul>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUNAS.map((col) => {
            const lista = c.pedidos.filter((p) => col.status.includes(p.status)).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
            return (
              <section key={col.id} aria-label={col.nome} className={aba === col.id ? '' : 'hidden lg:block'}>
                <h2 className="mb-3 hidden items-center gap-2 font-bold lg:flex"><span className="size-4 rounded-[4px]" style={{ background: `var(--via-${col.via})` }} />{col.nome}<span className="font-normal text-tinta2">{lista.length || ''}</span></h2>
                <div className="space-y-4"><AnimatePresence mode="popLayout" initial={false}>{lista.map((p) => <Via key={p.id} p={p} agora={agora} via={col.via} ocupado={indo} leitura={c.loja.leitura} abrir={() => setAberto(p.id)} avancar={() => { const s = proximo(p.tipo, p.status)!; if (s === 'enviado' || (s === 'concluido' && !p.pagoEm)) setAberto(p.id); else mudar(p, { para: s }) }} />)}</AnimatePresence></div>
                {!lista.length && <p className="rounded-loja border-2 border-dashed border-linha p-5 text-tinta2">{col.vazia}</p>}
              </section>
            )
          })}
        </div>
      )}
      <Folha aberta={!!pedido} aoFechar={() => setAberto(null)} titulo={pedido ? `Pedido ${pedido.codigo}` : ''} larga>{pedido && <Detalhe key={pedido.id} p={pedido} mudar={mudar} indo={indo} recado={recado} imprimir={(largura) => setImprimindo({ p: pedido, largura })} recarregar={() => { void c.atualizar(); if (verEncerrados) carregar(busca) }} />}</Folha>
      {imprimindo && <Comanda p={imprimindo.p} largura={imprimindo.largura} loja={c.loja.nome} fuso={c.loja.fuso} aoTerminar={fecharImpressao} />}
    </div>
  )
}

function Via({ p, agora, via, ocupado, leitura, abrir, avancar }: { p: Pedido; agora: number; via: string; ocupado: boolean; leitura: boolean; abrir: () => void; avancar: () => void }) {
  const prox = proximo(p.tipo, p.status)
  const atrasado = p.status === 'recebido' && agora - new Date(p.criadoEm).getTime() > 5 * 60_000
  return (
    <motion.article layout initial={{ y: -40, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="comanda bg-papel pb-[9px]">
      <button type="button" onClick={abrir} className="block w-full text-left" aria-label={`Abrir pedido ${p.codigo} de ${p.clienteNome}`}>
        <span className="flex items-baseline justify-between px-4 py-2" style={{ background: `var(--via-${via})` }}><strong className="text-2xl tracking-wide">{p.codigo}</strong><span className={atrasado ? 'rounded-full bg-tinta px-2.5 py-0.5 text-sm font-semibold text-white' : 'font-semibold'}>{ha(p.criadoEm, agora)}</span></span>
        <span className="block space-y-2 px-4 pt-3">
          <span className="flex items-start gap-2 font-semibold"><Icone nome={p.tipo === 'retirada' ? 'loja' : 'moto'} /><span>{p.clienteNome}<span className="block text-sm font-normal text-tinta2">{p.tipo === 'retirada' ? 'Retira na loja' : `${p.endereco?.bairro}, ${p.endereco?.cidade}`}</span></span></span>
          <span className="block">{p.itens.slice(0, 4).map((i) => <span key={i.id} className="block leading-snug"><strong>{i.quantidade}x</strong> {i.nome}{i.variacao && ` (${i.variacao})`}{(i.observacao || i.adicionais.length > 0) && <span className="block pl-6 text-sm text-tinta2">{[...i.adicionais.map((a) => `+ ${a.nome}`), i.observacao].filter(Boolean).join(', ')}</span>}</span>)}{p.itens.length > 4 && <span className="text-tinta2">e mais {p.itens.length - 4}</span>}</span>
          <span className="flex items-baseline justify-between border-t border-dashed border-linha pt-2"><span className={p.pagoEm ? 'font-semibold' : ''}>{p.pagoEm ? 'Pago' : NOME_METODO[p.metodo]}{p.parcelas > 1 && ` ${p.parcelas}x`}</span><strong className="text-lg tabular-nums">{reais(p.total)}</strong></span>
          {p.alerta && <span className="flex gap-2 rounded-loja bg-[var(--via-rosa)] px-3 py-2 font-semibold"><Icone nome="alerta" />{p.alerta}</span>}
        </span>
      </button>
      {prox && !leitura && <div className="p-4 pt-3"><button type="button" className="botao-cheio w-full" disabled={ocupado} onClick={avancar}>{botao(prox, p.tipo)}</button></div>}
      {(!prox || leitura) && <div className="h-4" />}
    </motion.article>
  )
}

const MOTIVOS = ['Item em falta', 'Não entregamos neste endereço', 'A loja está fechando', 'Pedido repetido', 'O cliente pediu para cancelar']
function Detalhe({ p, mudar, indo, recado, imprimir, recarregar }: { p: Pedido; mudar: (p: Pedido, m: Mudanca, fechar?: boolean) => void; indo: boolean; recado: ReturnType<typeof useAcao>['recado']; imprimir: (l: 58 | 80) => void; recarregar: () => void }) {
  const { loja } = useCentral()
  const [cancelando, setCancelando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [rastreio, setRastreio] = useState(p.rastreio)
  const [link, setLink] = useState('')
  const extra = useAcao()
  const rodape = useRef<HTMLDivElement>(null)
  const prox = proximo(p.tipo, p.status)
  const volta = p.status === 'concluido' || !encerrado(p.status) ? anterior(p.tipo, p.status) : null
  const acao = (a: Parameters<typeof ajustar>[2], ok = 'Salvo') => extra.executar(() => ajustar(loja.slug, p.id, a), ok, (l) => { if (a === 'link_entregador' && l) setLink(l); if (a === 'cancelar_link') setLink(''); recarregar() })
  const saidas = caminho(p.tipo).slice(caminho(p.tipo).indexOf(p.status) + 2)
  const receber = prox === 'concluido' && !p.pagoEm

  return (
    <>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-loja px-3 py-1.5 font-semibold" style={{ background: `var(--via-${viaDe(p.status)})` }}>{rotulo(p.status, p.tipo, loja.segmento)}</span><span className="text-tinta2">Feito em {diaHora(p.criadoEm, loja.fuso)}</span></div>
        {p.alerta && <div className="flex flex-wrap items-center justify-between gap-2 rounded-loja bg-[var(--via-rosa)] p-3"><span><strong>Problema na entrega:</strong> {p.alerta}</span><button type="button" className="botao-linha" onClick={() => acao('resolver_alerta', 'Alerta resolvido')}>Resolvido</button></div>}
        {SEM_VENDA.includes(p.status) && p.pagoEm && !p.devolvidoEm && <div className="flex flex-wrap items-center justify-between gap-2 rounded-loja bg-[var(--via-rosa)] p-3"><span><strong>Devolva {reais(p.total)} ao cliente.</strong> O pedido foi cancelado depois de pago. A devolução é feita no seu banco.</span><button type="button" className="botao-linha" onClick={() => acao('devolvido', 'Devolução registrada')}>Já devolvi</button></div>}
        {p.motivo && <p className="rounded-loja bg-papel p-3">Motivo: {p.motivo}</p>}

        <div className="grid gap-4 md:grid-cols-2">
          <section className="space-y-3 rounded-loja bg-papel p-4">
            <ul className="space-y-2.5">{p.itens.map((i) => <li key={i.id} className="flex justify-between gap-3"><span><strong>{i.quantidade}x</strong> {i.nome}{i.variacao && ` (${i.variacao})`}{i.adicionais.map((a, n) => <span key={n} className="block text-sm text-tinta2">+ {a.quantidade > 1 && `${a.quantidade}x `}{a.nome}</span>)}{i.observacao && <span className="mt-1 block rounded bg-[var(--via-amarela)] px-2 py-0.5 text-sm font-semibold">{i.observacao}</span>}</span><span className="tabular-nums">{reais(i.total)}</span></li>)}</ul>
            {p.observacao && <p className="rounded-loja bg-[var(--via-amarela)] px-3 py-2"><strong>Recado:</strong> {p.observacao}</p>}
            <dl className="space-y-1 border-t border-dashed border-linha pt-3 tabular-nums">
              {p.descontos.map((d) => <div key={d.nome} className="flex justify-between"><dt>{d.nome}</dt><dd>-{reais(d.valor)}</dd></div>)}
              {p.tipo !== 'retirada' && <div className="flex justify-between"><dt>{p.areaNome ?? 'Entrega'}</dt><dd>{p.entrega == null ? 'a combinar' : p.entrega ? reais(p.entrega) : 'grátis'}</dd></div>}
              <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{reais(p.total)}</dd></div>
            </dl>
          </section>
          <div className="space-y-4">
            <section className="space-y-2 rounded-loja bg-papel p-4">
              <p className="text-lg font-semibold">{p.clienteNome}</p><p>{mostrarTelefone(p.clienteTelefone)}</p>
              {p.endereco ? <p>{enderecoTexto(p.endereco)}{p.endereco.referencia && <span className="block text-tinta2">Referência: {p.endereco.referencia}</span>}</p> : <p className="font-semibold">Retira na loja</p>}
              <div className="flex flex-wrap gap-2 pt-1"><a className="botao-linha" href={linkWhatsapp(p.clienteTelefone)} target="_blank" rel="noreferrer"><IconeWhatsapp />Chamar</a>
                {!loja.leitura && <Confirmar pergunta="Bloquear este telefone?" sim="Bloquear" acao={() => extra.executar(() => bloquear(loja.slug, p.clienteTelefone, true), 'Telefone bloqueado')}>Bloquear</Confirmar>}</div>
            </section>
            <section className="space-y-2 rounded-loja bg-papel p-4">
              <p className="font-semibold">{pagamentoTexto(p)}</p>
              {p.trocoPara ? <p>Troco: {reais(p.trocoPara - p.total)}</p> : null}
              {p.pagoEm ? <p>Pago em {diaHora(p.pagoEm, loja.fuso)}{p.devolvidoEm && `. Devolvido em ${diaHora(p.devolvidoEm, loja.fuso)}`}</p> : p.metodo === 'pix' && <p className="text-tinta2">Confira no seu banco se o Pix de {reais(p.total)} caiu antes de marcar.</p>}
              {!loja.leitura && !SEM_VENDA.includes(p.status) && <button type="button" className="botao-linha" disabled={extra.indo} onClick={() => acao(p.pagoEm ? 'nao_pago' : 'pago')}>{p.pagoEm ? 'Desfazer pagamento' : 'Marcar como pago'}</button>}
            </section>
          </div>
        </div>

        {p.tipo === 'entrega' && !encerrado(p.status) && p.status !== 'recebido' && !loja.leitura && (
          <section className="rounded-loja bg-papel p-4"><h3 className="font-bold">Link do entregador</h3><p className="mb-3 text-tinta2">Abre só este pedido, com mapa, valor a receber e botões de status. Para de funcionar quando o pedido termina.</p>
            {link ? <div className="flex flex-wrap gap-2"><Copiar texto={link}>Copiar link</Copiar><a className="botao-linha" href={linkWhatsapp('', `Entrega ${p.codigo}: ${link}`)} target="_blank" rel="noreferrer"><IconeWhatsapp />Enviar</a><button type="button" className="min-h-11 px-2 underline" onClick={() => acao('cancelar_link', 'Link cancelado')}>Cancelar link</button></div>
              : <button type="button" className="botao-linha" disabled={extra.indo} onClick={() => acao('link_entregador', '')}><Icone nome="link" />{p.entregadorToken ? 'Mostrar link' : 'Criar link'}</button>}
          </section>
        )}
        <section className="flex flex-wrap items-center gap-2"><span className="mr-1 font-semibold">Imprimir</span><button type="button" className="botao-linha" onClick={() => imprimir(80)}><Icone nome="imprimir" />80 mm</button><button type="button" className="botao-linha" onClick={() => imprimir(58)}><Icone nome="imprimir" />58 mm</button></section>
        <details className="rounded-loja bg-papel p-4"><summary className="font-semibold">Andamento</summary><ul className="mt-3 space-y-1.5">{p.eventos.map((e, n) => <li key={n} className="flex gap-3"><span className="w-12 shrink-0 tabular-nums text-tinta2">{horaLocal(e.criadoEm, loja.fuso)}</span><span>{{ problema: 'Problema na entrega', pago: 'Marcado como pago', nao_pago: 'Pagamento desfeito', devolvido: 'Pix devolvido', cancelar_link: 'Link do entregador cancelado' }[e.status] ?? rotulo(e.status as Status, p.tipo, loja.segmento)} <span className="text-tinta2">por {e.autor}{e.detalhe && `: ${e.detalhe}`}</span></span></li>)}</ul></details>
        <Aviso recado={extra.recado ?? recado} />
      </div>

      {!loja.leitura && (prox || volta) && (
        <div ref={rodape} className="shrink-0 space-y-2 border-t border-linha bg-papel p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {cancelando ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mudar(p, { para: p.status === 'recebido' ? 'recusado' : 'cancelado', motivo }); setCancelando(false) }}>
              <Campo rotulo="Motivo, que o cliente vai ver"><input className="campo" list="motivos" required maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus /></Campo>
              <div className="flex flex-wrap gap-1.5">{MOTIVOS.map((m) => <button key={m} type="button" className="min-h-9 rounded-full border border-linha px-3 text-sm" onClick={() => setMotivo(m)}>{m}</button>)}</div>
              <div className="flex gap-2"><button className="botao-cheio flex-1" disabled={indo}>{p.status === 'recebido' ? 'Recusar pedido' : 'Cancelar pedido'}</button><button type="button" className="botao-linha" onClick={() => setCancelando(false)}>Voltar</button></div>
            </form>
          ) : (
            <>
              {prox === 'enviado' && <Campo rotulo="Código de rastreio (opcional)"><input className="campo" maxLength={60} value={rastreio} onChange={(e) => setRastreio(e.target.value)} /></Campo>}
              {receber ? <div className="grid gap-2 sm:grid-cols-2"><button type="button" className="botao-cheio min-h-13" disabled={indo} onClick={() => mudar(p, { para: 'concluido', recebeu: true }, true)}>{botao('concluido', p.tipo)} e pago</button><button type="button" className="botao-linha min-h-13" disabled={indo} onClick={() => mudar(p, { para: 'concluido' }, true)}>{botao('concluido', p.tipo)}, falta receber</button></div>
                : prox && <button type="button" className="botao-cheio min-h-13 w-full text-lg" disabled={indo} onClick={() => mudar(p, { para: prox, rastreio })}>{botao(prox, p.tipo)}</button>}
              <div className="flex flex-wrap gap-2">
                {p.status !== 'recebido' && !encerrado(p.status) && saidas.filter((s) => s !== 'concluido').map((s) => <button key={s} type="button" className="botao-linha" disabled={indo} onClick={() => mudar(p, { para: s })}>{botao(s, p.tipo)}</button>)}
                {volta && p.status !== 'recebido' && <button type="button" className="botao-linha" disabled={indo} onClick={() => mudar(p, { para: volta })}>Desfazer, voltar para {rotulo(volta, p.tipo, loja.segmento).toLowerCase()}</button>}
                {!encerrado(p.status) && <button type="button" className="min-h-11 px-3 font-semibold underline" onClick={() => setCancelando(true)}>{p.status === 'recebido' ? 'Recusar' : 'Cancelar pedido'}</button>}
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
