import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'
import { Tematico } from '@/components/vitrine/Tematico'
import { comLoja } from '@/lib/banco/conexao'
import { linkLoja } from '@/lib/links'
import { pedidoPorToken } from '@/lib/pedidos'
import { pixCopiaECola } from '@/lib/pix'
import type { Pix } from '@/lib/tipos'
import { linkWhatsapp, mensagemDoPedido } from '@/lib/whatsapp'
import { obterVitrine } from '../../dados'
import { Acompanhar } from './Acompanhar'

type P = { params: Promise<{ loja: string; token: string }>; searchParams: Promise<{ novo?: string }> }
export const metadata: Metadata = { title: 'Seu pedido', robots: { index: false }, referrer: 'no-referrer' }

export default async function PaginaPedido({ params, searchParams }: P) {
  const { loja: slug, token } = await params
  const { dados: { loja } } = await obterVitrine(slug, `/pedido/${token}`)
  const achado = await pedidoPorToken('token', token)
  if (!achado || achado.lojaId !== loja.id) notFound()
  const { entregadorToken: _, id: _id, alerta: _a, ...pedido } = achado.pedido
  let pix = null
  if (pedido.metodo === 'pix') {
    const [{ pix: p }] = await comLoja(loja.id, (t) => t.q<{ pix: Pix }>('select pix from app.lojas'))
    if (p.chave) {
      const codigo = pixCopiaECola({ chave: p.chave, nome: p.nome || loja.nome, cidade: p.cidade || loja.empresa.cidade || '', valor: pedido.total, id: pedido.codigo })
      pix = { codigo, qr: await QRCode.toDataURL(codigo, { margin: 1, width: 440 }), nome: p.nome || loja.nome }
    }
  }
  const mensagem = mensagemDoPedido(loja.nome, pedido, linkLoja(loja.slug, `/pedido/${token}`))
  return <Tematico tema={loja.tema}><Acompanhar inicial={{ ...pedido, eventos: pedido.eventos.filter((e) => e.status !== 'problema') }} loja={loja} pix={pix} whatsapp={linkWhatsapp(loja.whatsapp, mensagem)} conversa={linkWhatsapp(loja.whatsapp, `Olá! Sobre o pedido #${pedido.codigo}: `)} novo={(await searchParams).novo === '1'} /></Tematico>
}
