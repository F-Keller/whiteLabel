import { beforeAll, describe, expect, it } from 'vitest'
import * as a from '@/lib/admin'
import { type Banco, comLoja } from '@/lib/banco/conexao'
import { momentoNaLoja, somarDias } from '@/lib/horario'
import { iniciais } from '@/lib/lojas'
import { exportarPedidos, relatorio, resumirAnterior } from '@/lib/relatorio'
import { usarLinkSenha } from '@/lib/seguranca'
import { acharLoja, carregarVitrine } from '@/lib/vitrine'
import { bancoDeTeste, lojaDeTeste } from './apoio'

let b: Banco
beforeAll(async () => { b = await bancoDeTeste() })
const base: a.EntradaNovaLoja = { nome: 'Cantina', slug: 'cantina', segmento: 'restaurante', demonstracao: false, exemplos: true, primaria: '#225577', logo: null, diasTeste: 14, planoId: null, dono: { nome: 'Rosa', email: 'rosa@exemplo.com', papel: 'dono' } }
const hoje = momentoNaLoja('America/Sao_Paulo').data

describe('administração', () => {
  it('cria a loja pronta, com dono, e o link de senha vale uma vez', async () => {
    const r = await a.novaLoja('Admin', base)
    const v = await carregarVitrine(r.id)
    expect(v.dados.produtos.length).toBeGreaterThan(3)
    expect(v.dados.loja.tema.primaria).toBe('#225577')
    expect((await a.detalheLoja(r.id))!.loja).toMatchObject({ situacao: 'teste', testeAte: somarDias(hoje, 14) })
    expect(await usarLinkSenha(r.token!, 'uma senha qualquer')).toBe(true)
    expect(await usarLinkSenha(r.token!, 'outra senha')).toBe(false)
    // A mesma pessoa em outra loja: já tem senha, então não precisa de link.
    expect((await a.novaLoja('Admin', { ...base, slug: 'cantina-2' })).token).toBeNull()
  })
  it('não repete link nem aceita nome reservado', async () => {
    for (const [slug, erro] of [['cantina', 'outra loja'], ['admin', 'não pode'], ['Com Espaço', 'não pode']]) await expect(a.novaLoja('Admin', { ...base, slug, dono: null })).rejects.toThrow(erro)
  })
  it('mudar o link mantém o antigo apontando para a mesma loja', async () => {
    const { id } = (await acharLoja('cantina'))!
    await a.mudarLink('Admin', id, 'cantina-da-rosa')
    expect(await acharLoja('cantina')).toEqual({ id, slug: 'cantina-da-rosa' })
    await expect(a.novaLoja('Admin', { ...base, slug: 'cantina', dono: null })).rejects.toThrow('outra loja')
    await a.mudarLink('Admin', id, 'cantina')
    expect(await acharLoja('cantina-da-rosa')).toEqual({ id, slug: 'cantina' })
  })
  it('vence, tolera, suspende sozinha e volta ao registrar o pagamento', async () => {
    const { id } = (await acharLoja('cantina'))!
    const cobranca = { planoId: null, testeAte: null, demonstracao: false }
    const situacao = async () => (await a.detalheLoja(id))!.loja.situacao
    await a.salvarCobranca('Admin', id, { ...cobranca, venceEm: somarDias(hoje, -3) })
    expect(await situacao()).toBe('atrasada')
    expect((await carregarVitrine(id)).suspensa).toBe(false)
    await a.salvarCobranca('Admin', id, { ...cobranca, venceEm: somarDias(hoje, -30) })
    expect(await situacao()).toBe('suspensa')
    expect((await carregarVitrine(id)).suspensa).toBe(true)
    await a.registrarPagamento('Admin', id, { valor: 9900, valeAte: somarDias(hoje, 30) })
    expect(await situacao()).toBe('em_dia')
    await a.suspender('Admin', id, true)
    expect((await carregarVitrine(id)).suspensa).toBe(true)
  })
  it('só apaga loja de demonstração', async () => {
    await expect(a.excluirDemo((await acharLoja('cantina'))!.id)).rejects.toThrow('demonstração')
    const { id } = await a.novaLoja('Admin', { ...base, slug: 'para-apagar', demonstracao: true, segmento: 'moda', dono: null })
    await a.excluirDemo(id)
    expect(await acharLoja('para-apagar')).toBeNull()
  })
})

describe('relatórios', () => {
  it('soma só as vendas aceitas, no dia da loja, e protege a planilha', async () => {
    const l = await lojaDeTeste(b, 'loja-relatorio')
    const pedido = (codigo: string, status: string, total: number, em: string, nome = 'Ana') => b.tx((t) => t.q(`insert into app.pedidos (loja_id, codigo, token, chave, status, tipo, cliente_nome, cliente_telefone, metodo, subtotal, entrega, total, expira_em, criado_em)
      values ($1,$2,md5(random()::text)||md5(random()::text),$2,$3,'retirada',$6,'51987654321','pix',$4,0,$4,$5,$5)`, [l.id, codigo, status, total, em, nome]))
    await pedido('AAAA', 'concluido', 5000, '2026-03-10T23:30:00-03:00', '=HYPERLINK("http://x")')
    await pedido('BBBB', 'preparando', 3000, '2026-03-11T00:10:00-03:00')
    await pedido('CCCC', 'cancelado', 9000, '2026-03-10T12:00:00-03:00')
    await pedido('DDDD', 'recebido', 7000, '2026-03-10T12:00:00-03:00')
    const r = await comLoja(l.id, (t) => relatorio(t, 'America/Sao_Paulo', '2026-03-10', '2026-03-11'))
    expect(r.resumo).toEqual({ vendas: 8000, pedidos: 2, perdidos: 1 })
    expect(r.dias).toEqual([{ dia: '2026-03-10', pedidos: 1, total: 5000 }, { dia: '2026-03-11', pedidos: 1, total: 3000 }])
    expect(r.horas).toEqual([{ hora: 0, pedidos: 1 }, { hora: 23, pedidos: 1 }])
    // O período de comparação só vale se a loja já vendia desde o primeiro dia dele.
    expect(await comLoja(l.id, (t) => resumirAnterior(t, 'America/Sao_Paulo', '2026-03-12', '2026-03-13'))).toEqual({ vendas: 8000, pedidos: 2, perdidos: 1 })
    expect(await comLoja(l.id, (t) => resumirAnterior(t, 'America/Sao_Paulo', '2026-03-12', '2026-03-14'))).toBeNull()
    const csv = await comLoja(l.id, (t) => exportarPedidos(t, 'America/Sao_Paulo', '2026-03-10', '2026-03-10'))
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`)
    expect(csv).toContain('10/03/2026 23:30')
    expect(csv).not.toContain('BBBB')
  })
})

it('o logo automático usa as iniciais do nome', () => {
  expect(['Cantina da Rosa', 'Varal', 'Burger do Zé', 'A Casa'].map(iniciais)).toEqual(['CR', 'V', 'BZ', 'AC'])
})
