import type { Metadata } from 'next'
import QRCode from 'qrcode'
import { Bloco, Pagina } from '@/components/painel/campos'
import { Copiar } from '@/components/ui/Copiar'
import { IconeWhatsapp } from '@/components/ui/Icone'
import { linkLoja } from '@/lib/links'
import { acessoDaLoja } from '@/lib/sessao'
import { linkWhatsapp } from '@/lib/whatsapp'

export const metadata: Metadata = { title: 'Divulgar' }
export default async function Divulgar({ params }: { params: Promise<{ slug: string }> }) {
  const { loja } = await acessoDaLoja((await params).slug)
  const link = linkLoja(loja.slug)
  const qr = await QRCode.toDataURL(link, { width: 1200, margin: 2, errorCorrectionLevel: 'M' })
  return (
    <Pagina titulo="Divulgar" descricao="Coloque o link na bio do Instagram, no WhatsApp da loja e nos anúncios.">
      {link.includes('://localhost') && <p className="mb-4 rounded-loja bg-[var(--via-amarela)] px-4 py-3">Este endereço só abre neste computador. Depois de publicar o sistema, o link final aparece aqui.</p>}
      <Bloco titulo="Link da loja"><p className="break-all rounded-loja bg-fundo px-4 py-3 text-lg font-semibold">{link.replace(/^https?:\/\//, '')}</p><div className="flex flex-wrap gap-2"><Copiar texto={link} className="botao-cheio">Copiar link</Copiar><a className="botao-linha" target="_blank" rel="noreferrer" href={linkWhatsapp('', `Faça seu pedido na ${loja.nome}: ${link}`)}><IconeWhatsapp />Compartilhar</a></div></Bloco>
      <Bloco titulo="QR Code" descricao="Para a mesa, a sacola, a vitrine ou o panfleto. Teste com seu celular antes de imprimir muitos.">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR Code que abre ${link}`} className="size-56 rounded-loja border border-linha" />
        <a className="botao-linha" href={qr} download={`qrcode-${loja.slug}.png`}>Baixar imagem</a>
      </Bloco>
    </Pagina>
  )
}
