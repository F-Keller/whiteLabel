import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { type Banco, comLoja } from '@/lib/banco/conexao'
import * as p from '@/lib/painel'
import { criarPedido } from '@/lib/pedidos'
import { lerTudo } from '@/lib/vitrine'
import { bancoDeTeste, lojaDeTeste, type LojaTeste, pedidoDe } from './apoio'

let b: Banco, a: LojaTeste, outra: LojaTeste
const em = <T,>(l: LojaTeste, fn: (c: p.Ctx) => Promise<T>) => comLoja(l.id, (t) => fn({ t, lojaId: l.id, autor: 'Teste' }))
const tudo = (l: LojaTeste) => comLoja(l.id, lerTudo)
beforeAll(async () => { b = await bancoDeTeste(); a = await lojaDeTeste(b, 'loja-a'); outra = await lojaDeTeste(b, 'loja-b') })
const entrada = async (l: LojaTeste, id: string): Promise<p.EntradaProduto> => {
  const x = (await tudo(l)).produtos.find((y) => y.id === id)!
  return { ...x, estoqueVisto: x.estoque, variacoes: x.variacoes.map((v) => ({ ...v, estoqueVisto: v.estoque })) }
}

describe('produtos', () => {
  it('editar não desfaz a venda que aconteceu enquanto a tela estava aberta', async () => {
    await b.tx((t) => t.q('update app.variacoes set estoque = 5 where id = $1', [a.variacao]))
    const tela = await entrada(a, a.camiseta)
    await b.tx((t) => t.q('update app.variacoes set estoque = 3 where id = $1', [a.variacao]))
    await em(a, (c) => p.salvarProduto(c, { ...tela, nome: 'Camiseta nova' }))
    expect((await entrada(a, a.camiseta)).variacoes[0].estoque).toBe(3)
    await em(a, (c) => p.salvarProduto(c, { ...tela, variacoes: [{ ...tela.variacoes[0], estoque: 9 }] }))
    expect((await entrada(a, a.camiseta)).variacoes[0].estoque).toBe(9)
  })
  it('mudança de preço fica no histórico com o valor antigo e o novo', async () => {
    const x = await entrada(a, a.meia)
    await em(a, (c) => p.salvarProduto(c, { ...x, preco: 1290 }))
    const h = await comLoja(a.id, (t) => t.q('select detalhe from app.historico where acao = $1', ['Mudou o preço']))
    expect(h[0].detalhe).toContain('10,00')
    expect(h[0].detalhe).toContain('12,90')
  })
  it('recusa preço negativo, foto e produto de outra loja', async () => {
    const x = await entrada(a, a.meia)
    await expect(em(a, (c) => p.salvarProduto(c, { ...x, preco: -1 }))).rejects.toThrow('Informe o preço')
    const [foto] = await b.tx((t) => t.q('insert into app.imagens (loja_id, dados) values ($1, $2) returning id', [outra.id, Buffer.from('x')]))
    await expect(em(a, (c) => p.salvarProduto(c, { ...x, imagem: foto.id }))).rejects.toThrow('foto')
    await expect(em(outra, (c) => p.salvarProduto(c, { ...x, categoriaId: outra.categoria }))).rejects.toThrow('não existe mais')
    await em(outra, (c) => p.excluirProduto(c, a.meia))
    expect((await tudo(a)).produtos.some((y) => y.id === a.meia)).toBe(true)
  })
  it('categoria com produtos não é apagada', async () => {
    await expect(em(a, (c) => p.excluirCategoria(c, a.categoria))).rejects.toThrow('Mova ou exclua antes')
  })
})

describe('importação', () => {
  it('cria, junta tamanhos e atualiza sem apagar o que não veio na planilha', async () => {
    const l = await lojaDeTeste(b, 'loja-planilha')
    const csv = 'categoria;nome;descricao;preco;estoque;tamanho;cor\nCamisetas;Básica;Algodão;69,90;10;M;Preto\nCamisetas;Básica;Algodão;79,90;4;G;Preto\nBonés;Aba reta;;50;;;'
    expect(await em(l, (c) => p.importarProdutos(c, csv))).toEqual({ novos: 2, atualizados: 0 })
    let x = (await tudo(l)).produtos.find((y) => y.nome === 'Básica')!
    expect(x.variacoes.map((v) => [v.opcoes.Tamanho, v.preco ?? x.preco, v.estoque])).toEqual([['M', 6990, 10], ['G', 7990, 4]])
    expect(await em(l, (c) => p.importarProdutos(c, 'categoria;nome;preco;estoque;tamanho;cor\ncamisetas;básica;59,90;2;M;Preto\nCamisetas;Básica;59,90;1;GG;Preto'))).toEqual({ novos: 0, atualizados: 1 })
    x = (await tudo(l)).produtos.find((y) => y.nome === 'básica')!
    expect(x.descricao).toBe('Algodão')
    expect(x.variacoes.map((v) => [v.opcoes.Tamanho, v.preco ?? x.preco, v.estoque])).toEqual([['M', 5990, 2], ['G', 7990, 4], ['GG', 5990, 1]])
    // Só o preço, sem tamanho: os tamanhos continuam.
    await em(l, (c) => p.importarProdutos(c, 'categoria;nome;preco\nCamisetas;Básica;65'))
    x = (await tudo(l)).produtos.find((y) => y.nome === 'Básica')!
    expect(x.variacoes).toHaveLength(3)
    expect(x.preco).toBe(6500)
  })
})

describe('regras, entrega e Pix', () => {
  const regra: p.EntradaRegra = { id: null, tipo: 'cupom', nome: 'Teste', codigo: 'TESTE10', ativa: true, inicio: null, fim: null, dias: [], horaIni: null, horaFim: null, minimo: 0, produtos: [], categorias: [], areas: [], descontoTipo: 'percentual', descontoValor: 10, soma: true, limiteTotal: null, limiteCliente: 1, pagamento: null }
  it('confere a regra antes de salvar', async () => {
    await em(a, (c) => p.salvarRegra(c, regra))
    await expect(em(a, (c) => p.salvarRegra(c, regra))).rejects.toThrow('Já existe')
    await em(outra, (c) => p.salvarRegra(c, regra))
    await expect(em(a, (c) => p.salvarRegra(c, { ...regra, codigo: 'X', descontoValor: 5 }))).rejects.toThrow('código do cupom')
    await expect(em(a, (c) => p.salvarRegra(c, { ...regra, codigo: 'MUITO', descontoValor: 120 }))).rejects.toThrow('100%')
    await expect(em(a, (c) => p.salvarRegra(c, { ...regra, codigo: 'DATAS', inicio: '2026-12-10', fim: '2026-12-01' }))).rejects.toThrow('data final')
  })
  it('chave Pix inválida não é salva, e o histórico não guarda a chave inteira', async () => {
    const m = { dinheiro: true, debito: true, credito: true, pix: true }
    const d = { pagamentos: { entrega: m, retirada: m }, pix: { ativo: true, chave: 'nova-chave@exemplo.com', nome: 'Loja', cidade: 'Canoas' } }
    await expect(em(a, (c) => p.salvarPagamento(c, { ...d, pix: { ...d.pix, chave: 'abc' } }))).rejects.toThrow('Pix')
    await em(a, (c) => p.salvarPagamento(c, d))
    const [h] = await comLoja(a.id, (t) => t.q('select detalhe from app.historico where acao = $1', ['Mudou a chave Pix']))
    expect(h.detalhe).not.toContain('nova-chave@exemplo.com')
  })
  it('área precisa do que o tipo dela exige', async () => {
    const x = { id: null, nome: 'Área', tipo: 'cep', cidade: '', bairros: [], ufs: [], cepIni: '92010-000', cepFim: '92000-000', taxa: 500, prazo: '', minimo: 0, envio: false, ativa: true }
    await expect(em(a, (c) => p.salvarArea(c, x))).rejects.toThrow('faixa de CEP')
    await em(a, (c) => p.salvarArea(c, { ...x, cepFim: '92999-999' }))
  })
})

describe('clientes', () => {
  it('apagar os dados tira a pessoa e mantém o valor da venda', async () => {
    const l = await lojaDeTeste(b, 'loja-lgpd')
    const r = await criarPedido(l.id, pedidoDe(l))
    expect(r.ok).toBe(true)
    await expect(em(l, (c) => p.apagarDadosDoCliente(c, '51987654321'))).rejects.toThrow('em andamento')
    await b.tx((t) => t.q(`update app.pedidos set status = 'concluido' where loja_id = $1`, [l.id]))
    await em(l, (c) => p.apagarDadosDoCliente(c, '51987654321'))
    const [x] = await b.tx((t) => t.q('select cliente_nome, cliente_telefone, endereco, total from app.pedidos where loja_id = $1', [l.id]))
    expect(x).toEqual({ cliente_nome: 'Cliente removido', cliente_telefone: '', endereco: null, total: 5700 })
  })
})

describe('equipe', () => {
  it('um lojista não alcança a senha de quem usa outra loja, e a loja nunca fica sem dono', async () => {
    const c1 = await p.convidar(a.id, 'Teste', { nome: 'Dona A', email: 'a@exemplo.com', papel: 'dono' })
    expect(c1.token).toHaveLength(43)
    await expect(p.convidar(outra.id, 'Teste', { nome: 'Dona A', email: 'a@exemplo.com', papel: 'atendente' })).rejects.toThrow('suporte')
    const [m] = await p.listarEquipe(a.id)
    await expect(p.novaSenhaMembro(outra.id, 'Teste', m.id)).rejects.toThrow('não faz parte')
    await expect(p.mudarMembro(a.id, 'Teste', m.id, null)).rejects.toThrow('pelo menos um dono')
    await b.tx((t) => t.q(`insert into app.membros values ($1, $2, 'dono')`, [outra.id, m.id]))
    await expect(p.novaSenhaMembro(outra.id, 'Teste', m.id)).rejects.toThrow('outra loja')
    await expect(p.novaSenhaMembro(outra.id, 'Teste', randomUUID())).rejects.toThrow('não faz parte')
  })
})
