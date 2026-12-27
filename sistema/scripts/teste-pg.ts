// Roda os testes pelo driver "pg", o mesmo da publicação.
import { spawnSync } from 'node:child_process'
import './ambiente'

const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, TESTE_PG: '1' } })
process.exit(r.status ?? 1)
