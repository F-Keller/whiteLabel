// Atalho para usar o sistema sem instalar nada, a partir de qualquer pasta.
//   node scripts/iniciar.mjs start [porta]   abre o sistema
//   node scripts/iniciar.mjs dev [porta]     abre para desenvolvimento
//   node scripts/iniciar.mjs demo            recria as lojas de demonstração
//   node scripts/iniciar.mjs migrar | admin  comandos de publicação (veja docs/publicar.md)
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))
const [modo = 'start', ...resto] = process.argv.slice(2)
process.env.PATH = path.dirname(process.execPath) + path.delimiter + process.env.PATH
process.env.NEXT_TELEMETRY_DISABLED = '1'
const comandos = { demo: 'demo.ts', migrar: 'migrar.ts', admin: 'criar-admin.ts' }
if (comandos[modo]) {
  const r = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', `scripts/${comandos[modo]}`, ...resto], { stdio: 'inherit' })
  process.exit(r.status ?? 1)
}
// Só este computador acessa: a entrada de teste dá acesso de administração com um clique.
process.argv = [process.argv[0], 'next', modo, '-H', '127.0.0.1', '-p', resto[0] ?? '3000']
await import('../node_modules/next/dist/bin/next')
