import type { Metadata } from 'next'
import { comLoja } from '@/lib/banco/conexao'
import { pedidoPorToken } from '@/lib/pedidos'
import { encerrado } from '@/lib/status'
import { Entrega } from './Entrega'

export const metadata: Metadata = { title: 'Entrega', robots: { index: false }, referrer: 'no-referrer' }

export default async function PaginaEntrega({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const r = await pedidoPorToken('entregador_token', token)
  if (!r || encerrado(r.pedido.status)) return <main className="sistema grid min-h-dvh place-content-center gap-2 bg-fundo p-6 text-center font-texto text-tinta"><h1 className="text-2xl font-bold">Esta entrega já terminou</h1><p className="text-tinta2">O link deixa de funcionar quando o pedido é concluído ou cancelado. Se precisar, peça outro à loja.</p></main>
  const [loja] = await comLoja(r.lojaId, (t) => t.q<{ nome: string }>('select nome from app.lojas'))
  const { codigo, status, clienteNome, clienteTelefone, endereco, total, entrega, tipo, metodo, parcelas, trocoPara, pagoEm, alerta, observacao } = r.pedido
  return <Entrega token={token} loja={loja.nome} p={{ codigo, status, clienteNome, clienteTelefone, endereco, total, entrega, tipo, metodo, parcelas, trocoPara, pagoEm, alerta, observacao }} />
}
