import { reais } from './dinheiro'
import { DIAS } from './horario'
import { type Area, type Categoria, NOME_METODO, type Produto, type Regra } from './tipos'

export const TIPOS_REGRA: Record<Regra['tipo'], { nome: string; plural: string; explica: string }> = {
  preco_item: { nome: 'Preço promocional', plural: 'Preços promocionais', explica: 'Baixa o preço de produtos ou categorias' },
  desconto_valor: { nome: 'Desconto por valor', plural: 'Descontos por valor', explica: 'Quem compra mais ganha desconto' },
  cupom: { nome: 'Cupom', plural: 'Cupons', explica: 'Desconto para quem digita o código' },
  entrega_gratis: { nome: 'Entrega grátis', plural: 'Entrega grátis', explica: 'A partir de um valor, sem taxa' },
  condicao_pagamento: { nome: 'Condição de pagamento', plural: 'Condições de pagamento', explica: 'Libera cartão ou parcelas acima de um valor' },
}
const juntar = (l: string[]) => (l.length > 3 ? `${l.slice(0, 2).join(', ')} e mais ${l.length - 2}` : new Intl.ListFormat('pt-BR').format(l))
const dia = (d: string) => d.split('-').reverse().slice(0, 2).join('/')

/** Resume a regra em uma frase, para o lojista conferir se é isso mesmo. */
export function descrever(r: Regra, d: { produtos: Pick<Produto, 'id' | 'nome'>[]; categorias: Categoria[]; areas: Pick<Area, 'id' | 'nome'>[] }): string {
  const nomes = (ids: string[], l: { id: string; nome: string }[]) => ids.map((i) => l.find((x) => x.id === i)?.nome).filter((x): x is string => !!x)
  const alvo = [...nomes(r.categorias, d.categorias), ...nomes(r.produtos, d.produtos)]
  const valor = r.descontoTipo === 'percentual' ? `${r.descontoValor}% de desconto` : r.descontoTipo === 'preco' ? `Por ${reais(r.descontoValor)}` : r.descontoTipo === 'entrega' ? 'Entrega grátis' : `${reais(r.descontoValor)} de desconto`
  const p = r.pagamento
  const frase = {
    preco_item: valor, desconto_valor: valor, cupom: valor, entrega_gratis: 'Entrega grátis',
    condicao_pagamento: p ? `${p.somenteAcima ? 'Só aceita' : 'Aceita'} ${NOME_METODO[p.metodo].toLowerCase()}${p.parcelas > 1 ? ` em até ${p.parcelas}x` : ''}` : '',
  }[r.tipo]
  const apagado = (r.produtos.length + r.categorias.length > 0) && !alvo.length
  return [
    frase, alvo.length ? `em ${juntar(alvo)}` : apagado ? 'em produtos que não existem mais' : '',
    r.minimo > 0 && `acima de ${reais(r.minimo)}`, r.areas.length > 0 && `só em ${juntar(nomes(r.areas, d.areas))}`,
    r.dias.length > 0 && r.dias.length < 7 && juntar(r.dias.map((x) => (x === 0 || x === 6 ? `aos ${DIAS[x]}s` : `às ${DIAS[x]}s`))), r.horaIni && r.horaFim && `das ${r.horaIni} às ${r.horaFim}`,
    r.inicio && r.fim ? `de ${dia(r.inicio)} a ${dia(r.fim)}` : r.inicio ? `a partir de ${dia(r.inicio)}` : r.fim ? `até ${dia(r.fim)}` : '',
    r.limiteCliente && `${r.limiteCliente} por cliente`, r.limiteTotal && `até ${r.limiteTotal} usos no total`, r.tipo === 'cupom' && !r.soma && 'não soma com promoções',
  ].filter(Boolean).join(', ')
}
