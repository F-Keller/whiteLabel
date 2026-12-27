import { beforeAll, describe, expect, it } from 'vitest'
import { type Banco, comLoja } from '@/lib/banco/conexao'
import { criarPedido } from '@/lib/pedidos'
import { bancoDeTeste, type LojaTeste, lojaDeTeste, pedidoDe } from './apoio'

let b: Banco, a: LojaTeste, z: LojaTeste, tabelas: string[]
beforeAll(async () => {
  b = await bancoDeTeste()
  a = await lojaDeTeste(b, 'loja-a')
  z = await lojaDeTeste(b, 'loja-z')
  for (const l of [a, z]) {
    expect(await criarPedido(l.id, pedidoDe(l))).toMatchObject({ ok: true })
    await b.tx(async (t) => {
      const [u] = await t.q('insert into app.usuarios (email, nome) values ($1, $1) returning id', [`${l.id}@x.com`])
      await t.q(`insert into app.membros values ($1, $2, 'dono')`, [l.id, u.id])
      await t.q(`insert into app.mensalidades (loja_id, valor, vale_ate, registrado_por) values ($1, 1, '2027-01-01', 'x')`, [l.id])
      await t.q(`insert into app.imagens (loja_id, dados) values ($1, '\\x00')`, [l.id])
      await t.q(`insert into app.regras (loja_id, tipo, nome) values ($1, 'desconto_valor', 'x')`, [l.id])
      await t.q(`insert into app.contas (loja_id, nome, telefone, email) values ($1, 'x', '1', 'x@x.com')`, [l.id])
      await t.q(`insert into app.bloqueados (loja_id, telefone) values ($1, '1')`, [l.id])
      await t.q(`insert into app.historico (loja_id, autor, acao) values ($1, 'x', 'x')`, [l.id])
      await t.q(`insert into app.slugs_antigos values ($2, $1)`, [l.id, `velho-${l.id.slice(0, 8)}`])
    })
  }
  tabelas = (await b.tx((t) => t.q(`select table_name n from information_schema.columns where table_schema = 'app' and column_name = 'loja_id' order by 1`))).map((r) => r.n)
})
const dentro = (sql: string, p: unknown[] = []) => comLoja(a.id, (t) => t.q(sql, p))

describe('uma loja nunca alcança a outra', () => {
  it('toda tabela com loja_id tem segurança por linha', async () => {
    const semRls = await b.tx((t) => t.q(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where nspname = 'app' and relkind = 'r' and relname = any($1) and not relrowsecurity`, [[...tabelas, 'lojas']]))
    expect(semRls).toEqual([])
    expect(tabelas.length).toBeGreaterThan(14)
  })
  it('não lê linhas da outra loja em nenhuma tabela', async () => {
    for (const n of tabelas) {
      const total = await b.tx((t) => t.q(`select count(*)::int n from app.${n} where loja_id = $1`, [z.id]))
      expect(total[0].n, `${n} precisa ter dados para o teste valer`).toBeGreaterThan(0)
      const r = await dentro(`select * from app.${n} where loja_id = $1`, [z.id]).catch((e) => String(e))
      expect(typeof r === 'string' ? /permission denied/.test(r) : r.length === 0, n).toBe(true)
    }
    expect(await dentro('select slug from app.lojas')).toEqual([{ slug: 'loja-a' }])
  })
  it('não altera, apaga nem cria linhas na outra loja', async () => {
    for (const n of tabelas) {
      for (const sql of [`update app.${n} set loja_id = loja_id where loja_id = $1 returning 1`, `delete from app.${n} where loja_id = $1 returning 1`]) {
        const r = await dentro(sql, [z.id]).catch((e) => String(e))
        expect(typeof r === 'string' ? /permission denied/.test(r) : r.length === 0, `${n}: ${sql}`).toBe(true)
      }
    }
    await expect(dentro(`insert into app.categorias (loja_id, nome) values ($1, 'invasora')`, [z.id])).rejects.toThrow(/row-level security/)
    await expect(dentro(`update app.categorias set loja_id = $1`, [z.id])).rejects.toThrow(/row-level security/)
  })
  it('não liga um produto próprio à categoria da outra loja', async () => {
    await expect(dentro('update app.produtos set categoria_id = $1 where id = $2', [z.categoria, a.camiseta])).rejects.toThrow(/foreign key/)
  })
  it('não acessa usuários, sessões nem muda o próprio plano', async () => {
    for (const n of ['usuarios', 'sessoes', 'links_senha', 'erros', 'planos']) await expect(dentro(`select * from app.${n}`), n).rejects.toThrow(/permission denied/)
    for (const c of [`vence_em = '2099-01-01'`, `suspensa = false`, `slug = 'outro'`]) await expect(dentro(`update app.lojas set ${c}`), c).rejects.toThrow(/permission denied/)
    await expect(dentro('delete from app.historico')).rejects.toThrow(/permission denied/)
  })
  it('não aceita produto da outra loja no pedido', async () => {
    expect(await criarPedido(a.id, pedidoDe(z))).toMatchObject({ ok: false })
  })
})
