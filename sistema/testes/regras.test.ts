import { describe, expect, it } from 'vitest'
import { situacaoDaLoja } from '@/lib/assinatura'
import { calcular, type EntradaCalculo } from '@/lib/calculo'
import { contraste, variaveisDoTema } from '@/lib/cores'
import { centavos, reais } from '@/lib/dinheiro'
import { acharArea } from '@/lib/entrega'
import { momentoNaLoja, situacaoHorario } from '@/lib/horario'
import { cnpjValido, crc16, normalizarChave, pixCopiaECola } from '@/lib/pix'
import { lerProdutos } from '@/lib/planilha'
import { podeMudar } from '@/lib/status'
import { criarSlug, slugValido, telefoneBr } from '@/lib/texto'
import type { Area, Regra } from '@/lib/tipos'

const regra = (r: Partial<Regra>): Regra => ({
  id: 'r', tipo: 'desconto_valor', nome: 'Regra', codigo: null, ativa: true, inicio: null, fim: null, dias: [], horaIni: null, horaFim: null,
  minimo: 0, produtos: [], categorias: [], areas: [], descontoTipo: null, descontoValor: 0, soma: true, limiteTotal: null, limiteCliente: null, pagamento: null, ...r,
})
const terca = { data: '2026-12-29', dia: 2, hora: '20:00' }
const conta = (e: Partial<EntradaCalculo>) =>
  calcular({ itens: [], regras: [], metodos: { dinheiro: true, debito: true, credito: true, pix: true }, momento: terca, ...e })
const item = (preco: number, quantidade = 1, produtoId = 'p1', adicionais = 0) => ({ produtoId, categoriaId: 'c1', preco, adicionais, quantidade })

describe('exemplos da seção 10 do projeto', () => {
  it('X-Salada de R$ 28 por R$ 24, às terças', () => {
    const r = regra({ tipo: 'preco_item', produtos: ['p1'], dias: [2], descontoTipo: 'preco', descontoValor: 2400 })
    expect(conta({ itens: [item(2800, 2, 'p1', 400)], regras: [r] }).total).toBe(5600)
    expect(conta({ itens: [item(2800)], regras: [r], momento: { ...terca, dia: 3 } }).total).toBe(2800)
  })
  it('10% acima de R$ 100', () => {
    const r = regra({ minimo: 10000, descontoTipo: 'percentual', descontoValor: 10 })
    expect(conta({ itens: [item(10000)], regras: [r] }).total).toBe(9000)
    const antes = conta({ itens: [item(9000)], regras: [r] })
    expect(antes.total).toBe(9000)
    expect(antes.incentivos[0].texto).toBe('Faltam R$ 10,00 para ganhar 10% de desconto')
  })
  it('cupom BEMVINDO10, uma vez por telefone', () => {
    const cupom = regra({ tipo: 'cupom', codigo: 'BEMVINDO10', descontoTipo: 'percentual', descontoValor: 10, limiteCliente: 1 })
    const r = conta({ itens: [item(5600)], cupom, entrega: { areaId: 'a', taxa: 700 } })
    expect([r.desconto, r.total]).toEqual([560, 5740])
    expect(conta({ itens: [item(5600)], cupom, usosCupom: { total: 1, cliente: 1 } }).cupom).toMatchObject({ aplicado: false, motivo: 'Você já usou este cupom.' })
  })
  it('entrega grátis acima de R$ 80, só no Centro', () => {
    const r = regra({ tipo: 'entrega_gratis', minimo: 8000, areas: ['centro'] })
    expect(conta({ itens: [item(8000)], regras: [r], entrega: { areaId: 'centro', taxa: 700 } }).total).toBe(8000)
    expect(conta({ itens: [item(8000)], regras: [r], entrega: { areaId: 'outro', taxa: 700 } }).total).toBe(8700)
  })
  it('acima de R$ 150, libera crédito em até 3x', () => {
    const r = regra({ tipo: 'condicao_pagamento', minimo: 15000, pagamento: { metodo: 'credito', parcelas: 3, somenteAcima: false } })
    const credito = (v: number, x = r) => conta({ itens: [item(v)], regras: [x] }).pagamentos.find((p) => p.metodo === 'credito')!
    expect(credito(15000)).toMatchObject({ liberado: true, parcelas: 3 })
    expect(credito(13000)).toMatchObject({ liberado: true, parcelas: 1, dica: 'Faltam R$ 20,00 para parcelar em até 3x no cartão' })
    expect(credito(13000, { ...r, pagamento: { ...r.pagamento!, somenteAcima: true } }).liberado).toBe(false)
  })
})

describe('combinações', () => {
  const promo = regra({ tipo: 'preco_item', produtos: ['p1'], descontoTipo: 'preco', descontoValor: 2000 })
  const cupom = (v: number) => regra({ tipo: 'cupom', codigo: 'X', descontoTipo: 'percentual', descontoValor: v, soma: false })
  it('cupom que não soma: vale o melhor para o cliente', () => {
    expect(conta({ itens: [item(2800)], regras: [promo], cupom: cupom(10) })).toMatchObject({ total: 2000, cupom: { aplicado: false } })
    expect(conta({ itens: [item(2800)], regras: [promo], cupom: cupom(50) })).toMatchObject({ total: 1400, cupom: { aplicado: true } })
  })
  it('desconto maior que a compra não deixa o total negativo', () => {
    const c = regra({ tipo: 'cupom', codigo: 'X', descontoTipo: 'valor', descontoValor: 9999 })
    expect(conta({ itens: [item(2800)], cupom: c }).total).toBe(0)
    const auto = regra({ descontoTipo: 'valor', descontoValor: 2000 })
    expect(conta({ itens: [item(2800)], regras: [auto], cupom: c }).total).toBe(0)
  })
  it('condição de pagamento usa o valor já com desconto e sem entrega', () => {
    const regras = [regra({ descontoTipo: 'valor', descontoValor: 1000 }), regra({ tipo: 'condicao_pagamento', minimo: 15000, pagamento: { metodo: 'credito', parcelas: 3, somenteAcima: false } })]
    const r = conta({ itens: [item(15500)], regras, entrega: { areaId: 'a', taxa: 5000 } })
    expect(r.pagamentos.find((p) => p.metodo === 'credito')!.parcelas).toBe(1)
  })
  it('promoção que passa da meia-noite vale no dia em que começou', () => {
    const r = regra({ tipo: 'preco_item', dias: [2], horaIni: '22:00', horaFim: '02:00', descontoTipo: 'percentual', descontoValor: 50 })
    expect(conta({ itens: [item(1000)], regras: [r], momento: { data: '2026-12-30', dia: 3, hora: '01:00' } }).total).toBe(500)
    expect(conta({ itens: [item(1000)], regras: [r], momento: { data: '2026-12-29', dia: 2, hora: '01:00' } }).total).toBe(1000)
  })
  it('envio a combinar não entra no total', () => {
    expect(conta({ itens: [item(5000)], entrega: { areaId: 'a', taxa: null } })).toMatchObject({ total: 5000, entrega: { valor: null } })
  })
})

describe('horários', () => {
  const h = [{ dia: 5, abre: '18:00', fecha: '02:00' }]
  it('loja que fecha depois da meia-noite segue aberta à 1h', () => {
    expect(situacaoHorario(h, { data: '', dia: 6, hora: '01:00' })).toEqual({ aberta: true, texto: 'Aberto até 2h' })
    expect(situacaoHorario(h, { data: '', dia: 6, hora: '02:00' })).toEqual({ aberta: false, texto: 'Abre sexta às 18h' })
    expect(situacaoHorario(h, { data: '', dia: 5, hora: '17:59' }).texto).toBe('Abre hoje às 18h')
  })
  it('usa o relógio da loja, não o do servidor', () => {
    expect(momentoNaLoja('America/Sao_Paulo', new Date('2026-12-28T01:30:00Z'))).toEqual({ data: '2026-12-27', dia: 0, hora: '22:30' })
  })
})

describe('entrega', () => {
  const a = (x: Partial<Area>): Area => ({ id: x.nome!, nome: '', tipo: 'bairro', cidade: 'Canoas', bairros: [], ufs: [], cepIni: '', cepFim: '', taxa: 0, prazo: '', minimo: 0, envio: false, ativa: true, ...x })
  const areas = [a({ nome: 'uf', tipo: 'uf', ufs: ['RS'] }), a({ nome: 'cep', tipo: 'cep', cepIni: '92000-000', cepFim: '92999-999' }), a({ nome: 'centro', bairros: ['Centro', 'São José'] })]
  const e = { cep: '92010-000', bairro: 'sao josé ', cidade: 'CANOAS', uf: 'RS' }
  it('escolhe a área mais específica e ignora acentos', () => {
    expect(acharArea(areas, e)?.nome).toBe('centro')
    expect(acharArea(areas, { ...e, bairro: 'Outro' })?.nome).toBe('cep')
    expect(acharArea(areas, { ...e, cep: '90000000', cidade: 'Porto Alegre' })?.nome).toBe('uf')
    expect(acharArea(areas, { ...e, cep: '01001000', cidade: 'São Paulo', bairro: 'Centro', uf: 'SP' })).toBeNull()
  })
})

describe('pix', () => {
  it('confere com o exemplo do manual do Banco Central', () => {
    expect(crc16('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304')).toBe('1D3D')
    const p = pixCopiaECola({ chave: '123e4567-e12b-12d3-a456-426655440000', nome: 'Zé Lanches', cidade: 'São José', valor: 5740, id: 'A7K2' })
    expect(p.slice(0, -4)).toBe('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d3-a456-426655440000520400005303986540557.405802BR5910ZE LANCHES6008SAO JOSE62080504A7K26304')
  })
  it('valida chaves', () => {
    expect(normalizarChave('(11) 98765-4321')).toBeNull()
    expect(normalizarChave('+55 (11) 98765-4321')).toBe('+5511987654321')
    expect(normalizarChave('Loja@Exemplo.com')).toBe('loja@exemplo.com')
    expect(cnpjValido('11222333000181')).toBe(true)
    expect(cnpjValido('11222333000182')).toBe(false)
  })
})

describe('utilidades', () => {
  it('dinheiro', () => {
    expect(['28', '28,5', '1.234,50', 'R$ 12,00', '1.500', '12.5'].map(centavos)).toEqual([2800, 2850, 123450, 1200, 150000, 1250])
    expect(['', 'abc', '-5', '1,234'].map(centavos)).toEqual([null, null, null, null])
    expect(reais(123450)).toBe('R$ 1.234,50')
  })
  it('links e telefones', () => {
    expect(criarSlug('  Burger do Zé & Cia! ')).toBe('burger-do-ze-cia')
    expect(['admin', 'a', 'Loja', 'loja-'].some(slugValido)).toBe(false)
    expect(['(51) 98765-4321', '+55 51 98765-4321', '5133334444', '123'].map(telefoneBr)).toEqual(['51987654321', '51987654321', '5133334444', null])
  })
  it('toda combinação de cores fica legível', () => {
    for (const primaria of ['#ffff00', '#ffffff', '#000000', '#c8102e', '#7fff7f', '#888888'])
      for (const fundo of ['#ffffff', '#000000', '#777777', '#ffef9f', '#1b1b3a']) {
        const v = variaveisDoTema({ primaria, fundo, cantos: 8 })
        for (const [t, f] of [['--sobre-primaria', '--primaria'], ['--tinta', '--fundo'], ['--tinta-2', '--fundo'], ['--primaria-texto', '--fundo']])
          expect(contraste(v[t], v[f]), `${t} em ${primaria}/${fundo}`).toBeGreaterThanOrEqual(4.49)
      }
  })
  it('assinatura: teste, tolerância de 5 dias e suspensão', () => {
    const l = { suspensa: false, demonstracao: false, testeAte: '2026-12-10', venceEm: null as string | null, tolerancia: 5 }
    expect(['2026-12-10', '2026-12-15', '2026-12-16'].map((d) => situacaoDaLoja(l, d))).toEqual(['teste', 'atrasada', 'suspensa'])
    expect(situacaoDaLoja({ ...l, venceEm: '2027-01-10' }, '2026-12-16')).toBe('em_dia')
  })
  it('status: entregador só faz a parte dele', () => {
    expect(podeMudar('entrega', 'preparando', 'saiu', 'entregador')).toBe(true)
    expect(podeMudar('entrega', 'recebido', 'saiu', 'entregador')).toBe(false)
    expect(podeMudar('entrega', 'preparando', 'cancelado', 'entregador')).toBe(false)
    expect(podeMudar('retirada', 'preparando', 'saiu', 'loja')).toBe(false)
    expect(podeMudar('entrega', 'cancelado', 'recebido', 'loja')).toBe(false)
    expect(podeMudar('entrega', 'saiu', 'preparando', 'loja')).toBe(true)
  })
  it('planilha aponta as linhas com erro', () => {
    const r = lerProdutos('Categoria;Nome;Descrição;Preço;Estoque;Tamanho\r\nLanches;"X; ""tudo""";;28,00;;\r\n;Sem categoria;;abc;x;\r\nBlusas;Blusa;;50;3;M')
    expect(r.linhas).toHaveLength(2)
    expect(r.linhas[0].nome).toBe('X; "tudo"')
    expect(r.linhas[1]).toMatchObject({ preco: 5000, estoque: 3, variacao: { Tamanho: 'M' } })
    expect(r.erros).toEqual([{ linha: 3, texto: 'categoria vazia; preço inválido "abc"; estoque inválido "x"' }])
  })
})
