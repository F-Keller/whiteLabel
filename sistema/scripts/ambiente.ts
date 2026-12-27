import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const sair = (texto: string, codigo = 1): never => { console.log(texto); process.exit(codigo) }

/** Os comandos funcionam de qualquer pasta. Com --publicado, usam o banco da internet; sem isso, o deste computador. */
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))
const marca = process.argv.indexOf('--publicado')
if (marca > 0) {
  process.argv.splice(marca, 1)
  // O Next não lê este arquivo: assim o sistema aberto neste computador nunca mexe no banco dos clientes.
  if (!existsSync('.env.publicacao')) sair('Crie o arquivo .env.publicacao com DATABASE_URL e NEXT_PUBLIC_URL_BASE. Veja docs/publicar.md.')
  process.loadEnvFile('.env.publicacao')
} else for (const f of ['.env.local', '.env']) if (existsSync(f)) process.loadEnvFile(f)
