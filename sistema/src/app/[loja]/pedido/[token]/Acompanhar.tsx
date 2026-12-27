'use client'
import { motion, MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { Copiar } from '@/components/ui/Copiar'
import { Icone, IconeWhatsapp } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import { caminhoLoja } from '@/lib/links'
import type { Pedido } from '@/lib/pedidos'
import { caminho, encerrado, rotulo, SEM_VENDA } from '@/lib/status'
import type { LojaPublica } from '@/lib/tipos'
import { enderecoTexto, pagamentoTexto } from '@/lib/whatsapp'

type Visivel = Omit<Pedido, 'entregadorToken' | 'id' | 'alerta'>
type Props = { inicial: Visivel; loja: LojaPublica; pix: { codigo: string; qr: string; nome: string } | null; whatsapp: string; conversa: string; novo: boolean }

export function Acompanhar({ inicial, loja, pix, whatsapp, conversa, novo }: Props) {
  const [p, setP] = useState(inicial)
  const [enviou, setEnviou] = useState(false)
  const fim = encerrado(p.status)
  const semVenda = SEM_VENDA.includes(p.status)

  useEffect(() => {
    if (fim) return
    const buscar = async () => {
      if (document.hidden) return
      const r = await fetch(`/api/pedido/${p.token}`).then((x) => (x.ok ? x.json() : null)).catch(() => null)
      if (r) setP((a) => ({ ...a, ...r }))
    }
    const t = setInterval(buscar, 8000)
    document.addEventListener('visibilitychange', buscar)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', buscar) }
  }, [fim, p.token])

  const passos = caminho(p.tipo)
  const atual = passos.indexOf(p.status)
  const hora = (s: string) => { const e = p.eventos.findLast((x) => x.status === s); return e ? new Date(e.criadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: loja.fuso }) : '' }
  const destacarEnvio = novo && !enviou && p.status === 'recebido'

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-xl px-4 pb-16 pt-6">
        <a href={caminhoLoja(loja.slug)} className="inline-flex min-h-11 items-center gap-2 font-semibold"><Icone nome="voltar" />{loja.nome}</a>

        <motion.section initial={novo ? { y: 40, opacity: 0, rotate: -1.5 } : false} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 18 }} className="comanda mt-3 bg-papel px-5 pb-8 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-tinta2">Pedido</p><h1 className="font-titulo text-5xl leading-none tracking-wide">{p.codigo}</h1></div>
            <motion.span key={p.status} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} role="status" className={`rounded-loja px-3 py-1.5 text-right font-semibold ${semVenda ? 'border-2 border-tinta' : 'bg-primaria text-sobre'}`}>{rotulo(p.status, p.tipo, loja.segmento)}</motion.span>
          </div>

          {semVenda ? (
            <p className="mt-5 rounded-loja bg-suave p-4">{p.motivo ? <>Motivo: {p.motivo}</> : 'Fale com a loja para entender o que aconteceu ou fazer um novo pedido.'}{p.devolvidoEm && <span className="block font-semibold">A loja registrou a devolução do Pix.</span>}</p>
          ) : (
            <ol className="mt-6">
              {passos.map((s, i) => {
                const feito = i <= atual
                return (
                  <li key={s} aria-current={i === atual ? 'step' : undefined} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < passos.length - 1 && <span className="absolute left-[11px] top-6 h-full w-[3px] overflow-hidden rounded-full bg-linha"><motion.span className="block size-full origin-top bg-primaria" initial={false} animate={{ scaleY: i < atual ? 1 : 0 }} transition={{ duration: 0.6 }} /></span>}
                    <span className={`relative z-10 grid size-6.5 shrink-0 place-items-center rounded-full ${feito ? 'bg-primaria text-sobre' : 'border-[3px] border-linha bg-papel'}`}>
                      {feito && <Icone nome="certo" tam={16} />}
                      {i === atual && !fim && <motion.span aria-hidden className="absolute inset-0 rounded-full border-2 border-primaria" animate={{ scale: [1, 1.7], opacity: [0.7, 0] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeOut' }} />}
                    </span>
                    <span className={`flex flex-1 justify-between gap-3 ${i === atual ? 'font-semibold' : feito ? '' : 'text-tinta2'}`}>{rotulo(s, p.tipo, loja.segmento)}<span className="text-sm tabular-nums text-tinta2">{feito && hora(s)}</span></span>
                  </li>
                )
              })}
            </ol>
          )}
          {p.prazo && !fim && <p className="mt-5 flex gap-2.5"><Icone nome="relogio" />Prazo de {p.tipo === 'envio' ? 'envio' : 'entrega'}: <strong>{p.prazo}</strong></p>}
          {p.rastreio && <p className="mt-3">Rastreio: <strong>{p.rastreio}</strong></p>}
        </motion.section>

        {/* Depois que a loja aceita, reenviar o pedido só confundiria: o botão vira conversa. */}
        {!fim && p.status !== 'recebido' && <a href={conversa} target="_blank" rel="noreferrer" className="botao-linha mt-5 min-h-12 w-full"><IconeWhatsapp />Falar com a loja</a>}
        {p.status === 'recebido' && (
          <section className={`mt-5 ${destacarEnvio ? 'rounded-loja bg-suave p-4' : ''}`}>
            {destacarEnvio && <><h2 className="font-titulo text-2xl">Falta enviar para a loja</h2><p className="mb-3 mt-1">Seu pedido já está registrado. Toque no botão e, no WhatsApp, aperte enviar.</p></>}
            <motion.a href={whatsapp} target="_blank" rel="noreferrer" onClick={() => setEnviou(true)} animate={destacarEnvio ? { scale: [1, 1.025, 1] } : { scale: 1 }} transition={destacarEnvio ? { repeat: 3, duration: 1.1, delay: 0.8 } : undefined}
              className="flex min-h-14 w-full items-center justify-center gap-3 rounded-loja bg-[#0b6b3a] px-5 text-lg font-semibold text-white"><IconeWhatsapp tam={26} />{enviou ? 'Enviar de novo' : 'Enviar pedido no WhatsApp'}</motion.a>
          </section>
        )}

        {pix && !semVenda && (p.pagoEm ? <p className="mt-5 flex gap-2.5 rounded-loja bg-papel p-4 font-semibold"><Icone nome="certo" />A loja confirmou o pagamento.</p> : (
          <section className="mt-5 rounded-loja bg-papel p-5">
            <h2 className="font-titulo text-2xl">Pague {reais(p.total)} com Pix</h2>
            <p className="mt-1 text-tinta2">O dinheiro vai direto para {pix.nome}. Confira o nome no seu banco antes de pagar.{p.entrega == null && p.tipo === 'envio' && ' O envio ainda será combinado com a loja.'}</p>
            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pix.qr} alt="QR Code do Pix" className="size-44 rounded-loja bg-white p-1.5" />
              <div className="w-full min-w-0 flex-1 space-y-3"><Copiar texto={pix.codigo} className="botao-cheio w-full">Copiar código Pix</Copiar><p className="text-sm text-tinta2">No aplicativo do banco, escolha Pix copia e cola. Depois de pagar, mande o comprovante pelo WhatsApp: a loja confere e confirma aqui.</p></div>
            </div>
          </section>
        ))}

        <section className="mt-5 rounded-loja bg-papel p-5">
          <h2 className="mb-3 font-titulo text-2xl">Resumo</h2>
          <ul className="space-y-3">{p.itens.map((i) => <li key={i.id} className="flex justify-between gap-4"><span><strong>{i.quantidade}x</strong> {i.nome}{i.variacao && ` (${i.variacao})`}{i.adicionais.length > 0 && <span className="block text-sm text-tinta2">+ {i.adicionais.map((a) => (a.quantidade > 1 ? `${a.quantidade}x ${a.nome}` : a.nome)).join(', ')}</span>}{i.observacao && <span className="block text-sm italic text-tinta2">{i.observacao}</span>}</span><span className="tabular-nums">{reais(i.total)}</span></li>)}</ul>
          <dl className="mt-4 space-y-1 border-t border-dashed border-linha pt-4 tabular-nums">
            {p.descontos.map((d) => <div key={d.nome} className="flex justify-between text-destaque"><dt>{d.nome}</dt><dd>-{reais(d.valor)}</dd></div>)}
            {p.tipo !== 'retirada' && <div className="flex justify-between"><dt>{p.tipo === 'envio' ? 'Envio' : 'Entrega'}</dt><dd>{p.entrega == null ? 'a combinar' : p.entrega ? reais(p.entrega) : 'grátis'}</dd></div>}
            <div className="flex justify-between text-xl font-semibold"><dt>Total</dt><dd>{reais(p.total)}</dd></div>
          </dl>
          <div className="mt-4 space-y-2.5 border-t border-dashed border-linha pt-4">
            <p className="flex gap-3"><Icone nome={p.endereco ? 'mapa' : 'loja'} />{p.endereco ? enderecoTexto(p.endereco) : <>Retirada na loja{loja.empresa.endereco && `: ${loja.empresa.endereco}`}</>}</p>
            <p className="flex gap-3"><Icone nome="sacola" />{pagamentoTexto(p)}</p>
          </div>
        </section>
        <p className="mt-6 text-center text-sm text-tinta2">Guarde o link desta página para acompanhar. Ela se atualiza sozinha.</p>
      </main>
    </MotionConfig>
  )
}
