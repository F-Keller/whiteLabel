import { defineConfig } from 'vitest/config'
import path from 'node:path'
export default defineConfig({
  resolve: { alias: { '@': path.resolve('src') } },
  test: { include: ['testes/**/*.test.ts'], testTimeout: 20000, hookTimeout: 60000, maxWorkers: 3 },
})
