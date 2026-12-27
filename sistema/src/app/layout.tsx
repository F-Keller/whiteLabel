import type { Metadata, Viewport } from 'next'
import { NOME_SISTEMA, urlBase } from '@/lib/links'
import { classesDeFonte } from './fontes'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(urlBase()),
  title: NOME_SISTEMA,
  description: 'Sua loja em um link, com pedidos direto no WhatsApp.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={classesDeFonte}>
      <body>{children}</body>
    </html>
  )
}
