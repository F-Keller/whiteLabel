import { AsyncLocalStorage } from 'node:async_hooks'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Linha = Record<string, any>
export interface Tx {
  q<T = Linha>(sql: string, params?: unknown[]): Promise<T[]>
}
export interface Banco {
  tx<T>(fn: (t: Tx) => Promise<T>): Promise<T>
  exec(sql: string): Promise<void>
  fechar(): Promise<void>
}

/** Sem DATABASE_URL, o banco é local e as lojas de demonstração são criadas sozinhas. */
export const modoLocal = () => !process.env.DATABASE_URL

export async function abrirPglite(pasta?: string): Promise<Banco> {
  const { PGlite } = await import('@electric-sql/pglite')
  if (pasta && !existsSync(/*turbopackIgnore: true*/ pasta)) mkdirSync(pasta, { recursive: true })
  const db = await PGlite.create(pasta ?? 'memory://')
  return {
    tx: (fn) => db.transaction((t) => fn({ q: async (sql, params) => (await t.query(sql, params)).rows as never })) as never,
    exec: async (sql) => void (await db.exec(sql)),
    fechar: () => db.close(),
  }
}

export async function abrirPostgres(url: string, max = 5): Promise<Banco> {
  const { default: pg } = await import('pg')
  const endereco = new URL(url)
  const local = ['localhost', '127.0.0.1'].includes(endereco.hostname)
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n')
  endereco.searchParams.delete('sslmode')
  const pool = new pg.Pool({
    connectionString: endereco.toString(),
    max,
    idleTimeoutMillis: 10_000,
    ssl: local ? false : ca ? { ca } : { rejectUnauthorized: false },
  })
  return {
    async tx(fn) {
      const c = await pool.connect()
      try {
        await c.query('begin')
        const r = await fn({ q: async (sql, params) => (await c.query(sql, params)).rows as never })
        await c.query('commit')
        return r
      } catch (e) {
        await c.query('rollback').catch(() => {})
        throw e
      } finally {
        c.release()
      }
    },
    exec: async (sql) => void (await pool.query(sql)),
    fechar: () => pool.end(),
  }
}

export async function migrar(banco: Banco, pasta = path.join(/*turbopackIgnore: true*/ process.cwd(), 'migracoes')) {
  await banco.exec('create schema if not exists app; create table if not exists app.migracoes (nome text primary key, em timestamptz not null default now())')
  for (const nome of readdirSync(/*turbopackIgnore: true*/ pasta).filter((f) => f.endsWith('.sql')).sort()) {
    const [feita] = await banco.tx((t) => t.q('select 1 from app.migracoes where nome = $1', [nome]))
    if (feita) continue
    // A migração e o seu registro entram juntos ou não entram.
    await banco.exec(`begin;\n${readFileSync(/*turbopackIgnore: true*/ path.join(pasta, nome), 'utf8')}\ninsert into app.migracoes (nome) values ('${nome}');\ncommit;`)
  }
}

const global_ = globalThis as unknown as { __banco?: Promise<Banco> }

export function banco(): Promise<Banco> {
  global_.__banco ??= (async () => {
    if (modoLocal() && process.env.VERCEL) throw new Error('Falta a variável DATABASE_URL na Vercel. Veja docs/publicar.md.')
    if (!modoLocal()) return abrirPostgres(process.env.DATABASE_URL!)
    const b = await abrirPglite(path.join(/*turbopackIgnore: true*/ process.cwd(), '.dados', 'banco'))
    await migrar(b)
    const { criarDemonstracoes } = await import('@/lib/demo/criar')
    await criarDemonstracoes(b, { acessosDeTeste: true })
    return b
  })()
  global_.__banco.catch(() => (global_.__banco = undefined))
  return global_.__banco
}

/** Só para testes: troca o banco usado por todo o código. */
export const usarBanco = (b: Banco) => (global_.__banco = Promise.resolve(b))

/** Uma transação dentro de outra espera por ela mesma e trava. Melhor falhar na hora, com o motivo. */
const emTransacao = new AsyncLocalStorage<true>()
async function transacao<T>(fn: (t: Tx) => Promise<T>): Promise<T> {
  if (emTransacao.getStore()) throw new Error('Transação aberta dentro de outra. Use o mesmo "t" ou chame depois que a primeira terminar.')
  const b = await banco()
  return emTransacao.run(true, () => b.tx(fn))
}

/** Acesso total. Use apenas para login, painel do sistema e localizar a loja pelo link. */
export async function comoSistema<T>(fn: (t: Tx) => Promise<T>): Promise<T> {
  return transacao(fn)
}

/** Tudo que acontece dentro de uma loja passa por aqui: o banco só enxerga as linhas dela. */
export async function comLoja<T>(lojaId: string, fn: (t: Tx) => Promise<T>): Promise<T> {
  return transacao(async (t) => {
    await t.q(`select set_config('app.loja_id', $1, true)`, [lojaId])
    await t.q('set local role app_loja')
    return fn(t)
  })
}
