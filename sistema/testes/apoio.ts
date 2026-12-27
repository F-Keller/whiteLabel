import { randomUUID } from 'node:crypto'
import { abrirPglite, abrirPostgres, type Banco, migrar, usarBanco } from '@/lib/banco/conexao'

/** `npm run teste:pg` passa os mesmos testes pelo driver usado na publicação, que devolve datas e números de outro jeito. */
async function peloDriverPg(): Promise<Banco> {
  const [{ PGlite }, { PGLiteSocketServer }] = await Promise.all([import('@electric-sql/pglite'), import('@electric-sql/pglite-socket')])
  console.info('banco pelo driver pg')
  const porta = 20000 + (process.pid % 20000)
  await new PGLiteSocketServer({ db: await PGlite.create(), host: '127.0.0.1', port: porta }).start()
  return abrirPostgres(`postgres://postgres:postgres@127.0.0.1:${porta}/postgres`, 1)
}
export async function bancoDeTeste(): Promise<Banco> {
  const b = process.env.TESTE_PG ? await peloDriverPg() : await abrirPglite()
  await migrar(b)
  usarBanco(b)
  return b
}
const metodos = { dinheiro: true, debito: true, credito: true, pix: true }
export async function lojaDeTeste(b: Banco, slug: string) {
  return b.tx(async (t) => {
    const [l] = await t.q(`insert into app.lojas (slug, nome, segmento, tema, pagamentos, aceita_fora_horario, whatsapp, pix) values ($1, $1, 'moda', '{}', $2::jsonb, true, '51987654321', $3::jsonb) returning id`,
      [slug, JSON.stringify({ entrega: metodos, retirada: metodos }), JSON.stringify({ ativo: true, chave: 'loja@exemplo.com', nome: 'Loja', cidade: 'Canoas' })])
    const [c] = await t.q('insert into app.categorias (loja_id, nome) values ($1, $2) returning id', [l.id, 'Camisetas'])
    const [p] = await t.q(`insert into app.produtos (loja_id, categoria_id, nome, preco, eixos) values ($1, $2, 'Camiseta', 5000, '[{"nome":"Tamanho","valores":["M"]}]') returning id`, [l.id, c.id])
    const [v] = await t.q(`insert into app.variacoes (loja_id, produto_id, opcoes, estoque) values ($1, $2, '{"Tamanho":"M"}', 1) returning id`, [l.id, p.id])
    const [s] = await t.q(`insert into app.produtos (loja_id, categoria_id, nome, preco) values ($1, $2, 'Meia', 1000) returning id`, [l.id, c.id])
    const [g] = await t.q(`insert into app.grupos (loja_id, produto_id, nome, minimo, maximo, itens) values ($1, $2, 'Embalagem', 0, 1, '[{"id":"presente","nome":"Presente","preco":500}]') returning id`, [l.id, s.id])
    const [a] = await t.q(`insert into app.areas (loja_id, nome, tipo, cidade, bairros, taxa, minimo, prazo) values ($1, 'Centro', 'bairro', 'Canoas', '{Centro}', 700, 2000, '40 min') returning id`, [l.id])
    return { id: l.id as string, categoria: c.id as string, camiseta: p.id as string, variacao: v.id as string, meia: s.id as string, grupo: g.id as string, area: a.id as string }
  })
}
export const endereco = { cep: '92010-000', rua: 'Rua das Flores', numero: '120', complemento: '', bairro: 'Centro', cidade: 'Canoas', uf: 'RS', referencia: '' }
export type LojaTeste = Awaited<ReturnType<typeof lojaDeTeste>>
export const pedidoDe = (l: LojaTeste, x: Record<string, unknown> = {}) => ({
  chave: randomUUID(), itens: [{ produtoId: l.camiseta, variacaoId: l.variacao, quantidade: 1, observacao: '', adicionais: [] }], cupom: null, tipo: 'entrega',
  nome: 'Ana', telefone: '(51) 98765-4321', endereco, metodo: 'dinheiro', parcelas: 1, trocoPara: null, observacao: '', totalVisto: 5700, ...x,
})
