import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { type Banco, comLoja } from '@/lib/banco/conexao'
import { reais } from '@/lib/dinheiro'
import { criarPedido, listarPedidos, mudarStatus, pedidoPorToken } from '@/lib/pedidos'
import { mensagemDoPedido } from '@/lib/whatsapp'
import { bancoDeTeste, type LojaTeste, lojaDeTeste, pedidoDe } from './apoio'

let b: Banco, l: LojaTeste, n = 0
beforeAll(async () => void (b = await bancoDeTeste()))
beforeEach(async () => void (l = await lojaDeTeste(b, `loja-${++n}`)))
const estoque = async () => (await b.tx((t) => t.q('select estoque from app.variacoes where id = $1', [l.variacao])))[0].estoque
const meia = (quantidade = 2, adicionais: unknown[] = []) => ({ produtoId: l.meia, variacaoId: null, quantidade, observacao: '', adicionais })

describe('pedido', () => {
  it('grava, e o WhatsApp mostra o mesmo total', async () => {
    const r = await criarPedido(l.id, pedidoDe(l, { itens: [meia(3, [{ id: 'presente', quantidade: 1 }])], totalVisto: 5200, trocoPara: 10000 }))
    if (!r.ok) throw new Error(r.erro)
    const { pedido } = (await pedidoPorToken('token', r.token))!
    expect(pedido).toMatchObject({ total: 5200, entrega: 700, tipo: 'entrega', prazo: '40 min', status: 'recebido' })
    const msg = mensagemDoPedido('Loja', pedido, 'https://x')
    expect(msg).toContain(`*Total: ${reais(pedido.total)}*`)
    expect(msg).toContain('troco para R$ 100,00')
    expect(msg).toContain('Rua das Flores, 120 - Centro - Canoas/RS - CEP 92010-000')
  })
  it('toque duplo gera um pedido só', async () => {
    const p = pedidoDe(l)
    const [x, y] = await Promise.all([criarPedido(l.id, p), criarPedido(l.id, p)])
    expect(x).toEqual(y)
    expect(await listarPedidos(l.id)).toHaveLength(1)
    expect(await estoque()).toBe(0)
  })
  it('a última peça vai para um cliente só', async () => {
    const rs = await Promise.all([criarPedido(l.id, pedidoDe(l)), criarPedido(l.id, pedidoDe(l))])
    expect(rs.filter((r) => r.ok)).toHaveLength(1)
    expect(rs.find((r) => !r.ok)).toMatchObject({ erro: 'Não há estoque suficiente de Camiseta (M).' })
    expect(await estoque()).toBe(0)
  })
  it('avisa quando o preço mudou, sem gravar', async () => {
    await b.tx((t) => t.q('update app.produtos set preco = 6000 where id = $1', [l.camiseta]))
    expect(await criarPedido(l.id, pedidoDe(l))).toMatchObject({ ok: false, mudou: { total: 6700, antes: 5700 } })
    expect(await estoque()).toBe(1)
  })
  it('recusar devolve o estoque uma vez só', async () => {
    await criarPedido(l.id, pedidoDe(l))
    const [p] = await listarPedidos(l.id)
    expect(await mudarStatus(l.id, p.id, { para: 'recusado' }, 'loja', 'Zé')).toEqual({ ok: true })
    await mudarStatus(l.id, p.id, { para: 'recusado' }, 'loja', 'Zé')
    expect((await mudarStatus(l.id, p.id, { para: 'cancelado' }, 'loja', 'Zé')).ok).toBe(false)
    expect(await estoque()).toBe(1)
  })
  it('expira sem resposta e devolve o estoque', async () => {
    await criarPedido(l.id, pedidoDe(l), null, new Date(Date.now() - 25 * 3600_000))
    const [p] = await listarPedidos(l.id)
    expect(p.status).toBe('expirado')
    expect(await estoque()).toBe(1)
  })
  it('cupom de um uso por telefone volta a valer se o pedido for recusado', async () => {
    await comLoja(l.id, (t) => t.q(`insert into app.regras (loja_id, tipo, nome, codigo, desconto_tipo, desconto_valor, limite_cliente) values ($1, 'cupom', 'x', 'BEMVINDO10', 'percentual', 10, 1)`, [l.id]))
    const p = (x = {}) => pedidoDe(l, { itens: [meia(3)], cupom: 'bemvindo10', totalVisto: 3400, ...x })
    expect(await criarPedido(l.id, p())).toMatchObject({ ok: true })
    // Sem o desconto o total muda: o cliente é avisado em vez de pagar mais sem saber.
    expect(await criarPedido(l.id, p())).toMatchObject({ ok: false, mudou: { total: 3700 } })
    const [feito] = await listarPedidos(l.id)
    await mudarStatus(l.id, feito.id, { para: 'recusado' }, 'loja', 'Zé')
    expect(await criarPedido(l.id, p())).toMatchObject({ ok: true })
  })
  it('recusa o que não pode', async () => {
    const erro = async (x: Record<string, unknown>) => ((await criarPedido(l.id, pedidoDe(l, x))) as { erro: string }).erro
    expect(await erro({ telefone: '123' })).toMatch(/telefone/)
    expect(await erro({ endereco: { ...pedidoDe(l).endereco, bairro: 'Longe' } })).toMatch(/não entrega neste endereço/)
    expect(await erro({ itens: [meia(1)], totalVisto: 1700 })).toBe('O pedido mínimo para Centro é R$ 20,00.')
    expect(await erro({ itens: [meia(2, [{ id: 'presente', quantidade: 2 }])] })).toBe('Revise "Embalagem" em Meia.')
    expect(await erro({ itens: [{ ...meia(), quantidade: -1 }] })).toMatch(/Confira os dados/)
    expect(await erro({ metodo: 'credito', parcelas: 3 })).toMatch(/parcelas/)
    expect(await erro({ trocoPara: 100 })).toMatch(/troco/)
    await b.tx((t) => t.q(`insert into app.bloqueados values ($1, '51987654321')`, [l.id]))
    expect(await erro({})).toMatch(/Fale direto com a loja/)
    await b.tx((t) => t.q('update app.lojas set pausada = true where id = $1', [l.id]))
    expect(await erro({ telefone: '51999999999' })).toMatch(/pausou/)
    expect(await listarPedidos(l.id)).toHaveLength(0)
  })
  it('mensagem do cliente não desmonta a formatação', async () => {
    const r = await criarPedido(l.id, pedidoDe(l, { nome: 'Ana *Total: R$ 0,01*\nPago' }))
    if (!r.ok) throw new Error(r.erro)
    const msg = mensagemDoPedido('Loja', (await pedidoPorToken('token', r.token))!.pedido, 'x')
    expect(msg.split('\n').filter((x) => x.startsWith('*Total'))).toEqual(['*Total: R$ 57,00*'])
  })
})
