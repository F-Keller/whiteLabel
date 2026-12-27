'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Icone } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import type { Pedido } from '@/lib/pedidos'
import { mostrarTelefone } from '@/lib/texto'
import { NOME_METODO } from '@/lib/tipos'
import { enderecoTexto } from '@/lib/whatsapp'
import { atualizarEntrega } from './acoes'

type P = Pick<Pedido, 'codigo' | 'status' | 'clienteNome' | 'clienteTelefone' | 'endereco' | 'total' | 'entrega' | 'tipo' | 'metodo' | 'parcelas' | 'trocoPara' | 'pagoEm' | 'alerta' | 'observacao'>

export function Entrega({ token, loja, p }: { token: string; loja: string; p: P }) {
  const [tela, setTela] = useState<'' | 'pagamento' | 'problema'>('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [indo, iniciar] = useTransition()
  const router = useRouter()
  const enviar = (acao: 'saiu' | 'concluido' | 'problema', extra = {}) => iniciar(async () => {
    const r = await atualizarEntrega(token, acao, extra)
    setErro(r.ok ? '' : r.erro)
    if (r.ok) setTela('')
    router.refresh()
  })
  const aberto = p.status === 'aceito' || p.status === 'preparando'
  return (
    <main className="sistema mx-auto flex min-h-dvh max-w-md flex-col gap-4 bg-fundo p-4 font-texto text-tinta">
      <section className="comanda bg-papel px-5 pb-8 pt-5">
        <p className="text-tinta2">Entrega de {loja}</p>
        <h1 className="text-4xl font-bold tracking-wide">{p.codigo}</h1>
        <p className="mt-4 text-xl font-semibold">{p.clienteNome}</p>
        {p.endereco && <><p className="mt-1 text-lg leading-snug">{enderecoTexto(p.endereco)}</p>{p.endereco.referencia && <p className="mt-1 text-tinta2">Referência: {p.endereco.referencia}</p>}</>}
        {p.observacao && <p className="mt-2 rounded-loja bg-[var(--via-amarela)] px-3 py-2">{p.observacao}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a className="botao-linha" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.endereco ? `${p.endereco.rua}, ${p.endereco.numero}, ${p.endereco.bairro}, ${p.endereco.cidade} ${p.endereco.uf}` : '')}`}><Icone nome="mapa" />Mapa</a>
          <a className="botao-linha" href={`tel:+55${p.clienteTelefone}`} aria-label={`Ligar para ${mostrarTelefone(p.clienteTelefone)}`}><Icone nome="telefone" />Ligar</a>
        </div>
      </section>
      <section className={`rounded-loja p-5 ${p.pagoEm ? 'bg-[var(--via-verde)]' : 'bg-[var(--via-amarela)]'}`}>
        {p.pagoEm ? <p className="text-xl font-bold">Já está pago. Não cobre nada.</p> : <>
          <p>Receber do cliente</p><p className="text-4xl font-bold tabular-nums">{reais(p.total)}</p>
          <p className="mt-1 text-lg">{NOME_METODO[p.metodo]}{p.parcelas > 1 && ` em ${p.parcelas}x`}</p>
          {p.trocoPara ? <p className="mt-1 text-lg font-semibold">Leve {reais(p.trocoPara - p.total)} de troco (cliente paga com {reais(p.trocoPara)})</p> : null}
          {p.metodo === 'pix' && <p className="mt-1">Confirme com a loja se o Pix caiu.</p>}
        </>}
      </section>
      {p.alerta && <p className="rounded-loja bg-[var(--via-rosa)] p-4"><strong>Problema avisado à loja:</strong> {p.alerta}</p>}
      <section className="mt-auto space-y-2 pb-[env(safe-area-inset-bottom)]">
        {erro && <p role="alert" className="font-semibold text-red-800">{erro}</p>}
        {tela === 'pagamento' ? <>
          <p className="text-center text-lg font-semibold">Recebeu {reais(p.total)}?</p>
          <button className="botao-cheio min-h-16 w-full text-xl" disabled={indo} onClick={() => enviar('concluido', { recebeu: true })}>Sim, recebi e entreguei</button>
          <button className="botao-linha min-h-14 w-full" disabled={indo} onClick={() => enviar('concluido', { recebeu: false })}>Entreguei sem receber</button>
          <button className="min-h-11 w-full underline" onClick={() => setTela('')}>Voltar</button>
        </> : tela === 'problema' ? <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); enviar('problema', { motivo }) }}>
          <label className="block"><span className="rotulo">O que aconteceu?</span><textarea className="campo min-h-24" required maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: ninguém atende no endereço" /></label>
          <button className="botao-cheio min-h-14 w-full" disabled={indo}>Avisar a loja</button><button type="button" className="min-h-11 w-full underline" onClick={() => setTela('')}>Voltar</button>
        </form> : <>
          {aberto && <button className="botao-cheio min-h-16 w-full text-xl" disabled={indo} onClick={() => enviar('saiu')}>Saiu para entrega</button>}
          {p.status === 'saiu' && <button className="botao-cheio min-h-16 w-full text-xl" disabled={indo} onClick={() => (p.pagoEm ? enviar('concluido') : setTela('pagamento'))}>Entregue</button>}
          {p.status === 'recebido' && <p className="rounded-loja bg-papel p-4 text-center">Espere a loja aceitar este pedido.</p>}
          <button className="botao-linha min-h-14 w-full" onClick={() => setTela('problema')}>Problema na entrega</button>
        </>}
      </section>
    </main>
  )
}
