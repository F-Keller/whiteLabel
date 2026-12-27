import { reais } from './dinheiro'
import { dentroDaFaixa, type Momento } from './horario'
import { type Metodo, NOME_METODO, type Regra } from './tipos'

export type ItemCalculo = { produtoId: string; categoriaId: string; preco: number; adicionais: number; quantidade: number }
export type EntradaCalculo = {
  itens: ItemCalculo[]
  regras: Regra[]
  /** Regra do cupom digitado, já localizada. */
  cupom?: Regra | null
  usosCupom?: { total: number; cliente: number }
  /** taxa null = a combinar. Sem entrega = retirada ou endereço ainda não informado. */
  entrega?: { areaId: string; taxa: number | null } | null
  metodos: Record<Metodo, boolean>
  momento: Momento
}
export type Linha = { precoOriginal: number; precoUnit: number; total: number; promocao: string | null }
export type Desconto = { nome: string; valor: number }
export type OpcaoPagamento = { metodo: Metodo; liberado: boolean; parcelas: number; dica: string | null }
export type Calculo = {
  linhas: Linha[]
  subtotal: number
  descontos: Desconto[]
  desconto: number
  produtos: number
  entrega: { valor: number | null; original: number | null; gratis: boolean } | null
  total: number
  pagamentos: OpcaoPagamento[]
  cupom: { codigo: string; aplicado: boolean; motivo: string } | null
  incentivos: { falta: number; texto: string }[]
}

export function valendo(r: Regra, m: Momento) {
  if (!r.ativa || (r.inicio && m.data < r.inicio) || (r.fim && m.data > r.fim)) return false
  const dias = r.dias.length ? r.dias : [0, 1, 2, 3, 4, 5, 6]
  if (!r.horaIni || !r.horaFim) return dias.includes(m.dia)
  return dias.some((d) => dentroDaFaixa(m, d, r.horaIni!, r.horaFim!))
}
const atinge = (r: Regra, i: ItemCalculo) =>
  (!r.produtos.length && !r.categorias.length) || r.produtos.includes(i.produtoId) || r.categorias.includes(i.categoriaId)
const soma = (ns: number[]) => ns.reduce((a, b) => a + b, 0)
function abater(r: Regra, base: number) {
  const v = r.descontoTipo === 'percentual' ? Math.floor((base * r.descontoValor) / 100) : r.descontoTipo === 'valor' ? r.descontoValor : 0
  return Math.min(v, base)
}

type Parcial = Pick<Calculo, 'linhas' | 'subtotal' | 'descontos' | 'desconto' | 'produtos'> & { cupomEntrega: boolean }

function montar(e: EntradaCalculo, regras: Regra[], cupom: Regra | null): Parcial {
  const bruto = soma(e.itens.map((i) => (i.preco + i.adicionais) * i.quantidade))
  const linhas = e.itens.map((i): Linha => {
    let base = i.preco
    let promocao: string | null = null
    for (const r of regras) {
      if (r.tipo !== 'preco_item' || bruto < r.minimo || !atinge(r, i)) continue
      const novo = r.descontoTipo === 'preco' ? Math.min(i.preco, r.descontoValor) : i.preco - abater(r, i.preco)
      if (novo < base) [base, promocao] = [novo, r.nome]
    }
    return { precoOriginal: i.preco + i.adicionais, precoUnit: base + i.adicionais, total: (base + i.adicionais) * i.quantidade, promocao }
  })
  const subtotal = soma(linhas.map((l) => l.total))
  const elegivel = (r: Regra) => soma(linhas.map((l, n) => (atinge(r, e.itens[n]) && (r.soma || r.tipo === 'cupom' || !l.promocao) ? l.total : 0)))

  const descontos: Desconto[] = []
  let melhor: Desconto | null = null
  for (const r of regras) {
    if (r.tipo !== 'desconto_valor') continue
    const base = elegivel(r)
    const valor = base > 0 && base >= r.minimo ? abater(r, base) : 0
    if (valor > (melhor?.valor ?? 0)) melhor = { nome: r.nome, valor }
  }
  if (melhor) descontos.push(melhor)
  let cupomEntrega = false
  if (cupom) {
    const base = Math.min(elegivel(cupom), subtotal - (melhor?.valor ?? 0))
    if (cupom.descontoTipo === 'entrega') cupomEntrega = true
    else {
      const valor = abater(cupom, base)
      if (valor > 0) descontos.push({ nome: `Cupom ${cupom.codigo}`, valor })
    }
  }
  const desconto = soma(descontos.map((d) => d.valor))
  return { linhas, subtotal, descontos, desconto, produtos: subtotal - desconto, cupomEntrega }
}

function problemaDoCupom(e: EntradaCalculo, c: Regra): string | null {
  if (!valendo(c, e.momento)) return 'Este cupom não está valendo agora.'
  if (c.limiteTotal != null && (e.usosCupom?.total ?? 0) >= c.limiteTotal) return 'Este cupom já atingiu o limite de usos.'
  if (c.limiteCliente != null && (e.usosCupom?.cliente ?? 0) >= c.limiteCliente) return 'Você já usou este cupom.'
  const base = soma(e.itens.map((i) => (atinge(c, i) ? (i.preco + i.adicionais) * i.quantidade : 0)))
  if (!base) return 'Este cupom não vale para os itens da sacola.'
  if (base < c.minimo) return `Faltam ${reais(c.minimo - base)} em produtos para usar este cupom.`
  if (c.descontoTipo === 'entrega' && !e.entrega) return 'Este cupom vale para entrega. Informe o endereço para aplicar.'
  if (c.descontoTipo === 'entrega' && c.areas.length && !c.areas.includes(e.entrega!.areaId)) return 'Este cupom não vale para o seu endereço.'
  return null
}

/** Única fonte de preços do sistema: a tela usa para mostrar e o servidor para gravar. */
export function calcular(e: EntradaCalculo): Calculo {
  const regras = e.regras.filter((r) => r.tipo !== 'cupom' && valendo(r, e.momento))
  let p = montar(e, regras, null)
  let cupom: Calculo['cupom'] = null
  let entregaGratisCupom = false

  if (e.cupom) {
    const codigo = e.cupom.codigo!
    const problema = e.itens.length ? problemaDoCupom(e, e.cupom) : 'Adicione itens para usar o cupom.'
    if (problema) cupom = { codigo, aplicado: false, motivo: problema }
    else if (e.cupom.soma || e.cupom.descontoTipo === 'entrega') {
      p = montar(e, regras, e.cupom)
      entregaGratisCupom = p.cupomEntrega
      cupom = { codigo, aplicado: true, motivo: '' }
    } else {
      // Não soma com promoções: compara os dois caminhos e fica com o mais barato.
      const so = montar(e, regras.filter((r) => r.tipo !== 'preco_item' && r.tipo !== 'desconto_valor'), e.cupom)
      if (so.produtos < p.produtos) {
        const tinha = p.desconto > 0 || p.linhas.some((l) => l.promocao)
        p = so
        cupom = { codigo, aplicado: true, motivo: tinha ? 'O cupom substitui as promoções da loja, porque dá um desconto maior.' : '' }
      } else cupom = { codigo, aplicado: false, motivo: 'As promoções da loja já dão um desconto igual ou maior que o do cupom.' }
    }
  }

  const incentivos: Calculo['incentivos'] = []
  const falta = (r: Regra, base: number, fim: string) => {
    if (p.produtos > 0 && r.minimo > base) incentivos.push({ falta: r.minimo - base, texto: `Faltam ${reais(r.minimo - base)} para ${fim}` })
  }

  let entrega: Calculo['entrega'] = null
  if (e.entrega) {
    const { areaId, taxa } = e.entrega
    const gratis = entregaGratisCupom || regras.some((r) => r.tipo === 'entrega_gratis' && p.produtos >= r.minimo && (!r.areas.length || r.areas.includes(areaId)))
    entrega = { valor: gratis ? 0 : taxa, original: taxa, gratis: gratis && taxa !== 0 }
  }
  for (const r of regras) {
    if (r.tipo === 'entrega_gratis' && !entrega?.gratis && (e.entrega ? e.entrega.taxa !== 0 && (!r.areas.length || r.areas.includes(e.entrega.areaId)) : !r.areas.length))
      falta(r, p.produtos, 'ganhar entrega grátis')
    if (r.tipo === 'desconto_valor' && !p.descontos.length && !r.produtos.length && !r.categorias.length)
      falta(r, p.subtotal, `ganhar ${r.descontoTipo === 'percentual' ? `${r.descontoValor}%` : reais(r.descontoValor)} de desconto`)
  }

  const pagamentos = (Object.keys(NOME_METODO) as Metodo[]).filter((m) => e.metodos[m]).map((metodo): OpcaoPagamento => {
    const dele = regras.filter((r) => r.tipo === 'condicao_pagamento' && r.pagamento?.metodo === metodo)
    const atingidas = dele.filter((r) => p.produtos >= r.minimo)
    const restritas = dele.filter((r) => r.pagamento!.somenteAcima)
    const liberado = !restritas.length || atingidas.length > 0
    const parcelas = metodo === 'credito' ? Math.max(1, ...atingidas.map((r) => r.pagamento!.parcelas)) : 1
    const proxima = dele.filter((r) => p.produtos < r.minimo && (!liberado || r.pagamento!.parcelas > parcelas)).sort((a, b) => a.minimo - b.minimo)[0]
    let dica: string | null = null
    if (proxima) {
      const n = proxima.pagamento!.parcelas
      const ganho = metodo === 'credito' && n > 1 ? (liberado ? `parcelar em até ${n}x no cartão` : `pagar com cartão em até ${n}x`) : `pagar com ${NOME_METODO[metodo].toLowerCase()}`
      falta(proxima, p.produtos, ganho)
      dica = `Faltam ${reais(proxima.minimo - p.produtos)} para ${ganho}`
    }
    return { metodo, liberado, parcelas, dica }
  })

  const { cupomEntrega: _, ...resto } = p
  return { ...resto, entrega, total: p.produtos + (entrega?.valor ?? 0), pagamentos, cupom, incentivos: incentivos.sort((a, b) => a.falta - b.falta).slice(0, 2) }
}
