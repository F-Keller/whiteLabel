import type { NextConfig } from 'next'
import path from 'node:path'

const dominio = process.env.NEXT_PUBLIC_DOMINIO_LOJAS

const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp'],
  turbopack: { root: path.resolve('.') },
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Só o próprio sistema pode mostrar estas páginas dentro de um quadro: evita que outro site se passe pela loja.
          { key: 'Content-Security-Policy', value: `frame-ancestors 'self'${dominio ? ` https://${dominio} https://*.${dominio}` : ''}` },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // Links com código secreto não devem vazar para outros sites.
      { source: '/entrega/:token', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
    ]
  },
}
export default config
