import type { Area, Eixo, Regra } from '@/lib/tipos'
import * as i from './ilustracoes'

export type ItemDemo = {
  nome: string; descricao: string; preco: number; arte?: string; destaque?: boolean; eixos?: Eixo[]; estoque?: (o: Record<string, string>) => number
  grupos?: { nome: string; minimo: number; maximo: number; itens: [string, number][] }[]
}
export type LojaDemo = {
  categorias: { nome: string; itens: ItemDemo[] }[]
  areas: Partial<Area>[]
  regras: (Partial<Regra> & { doProduto?: string; daCategoria?: string; daArea?: string })[]
}
const AMARELO = '#FFE7A3', ROSA = '#FFD9C7', VERDE = '#DCEFD2', AZUL = '#DCE9F8'
const extras = { nome: 'Turbine seu lanche', minimo: 0, maximo: 5, itens: [['Bacon', 500], ['Queijo extra', 400], ['Ovo', 300], ['Carne extra', 900], ['Cebola caramelizada', 350]] as [string, number][] }
const molhos = { nome: 'Escolha até 3 molhos', minimo: 0, maximo: 3, itens: [['Maionese da casa', 0], ['Barbecue', 0], ['Mostarda e mel', 0], ['Pimenta', 0]] as [string, number][] }

export const LANCHERIA: LojaDemo = {
  categorias: [
    { nome: 'Lanches', itens: [
      { nome: 'X-Salada', descricao: 'Pão brioche, carne de 120 g, queijo, alface e tomate.', preco: 2800, destaque: true, arte: i.lanche(AMARELO, ['alface', 'tomate', 'queijo', 'carne']), grupos: [extras, molhos] },
      { nome: 'Zé Duplo', descricao: 'Duas carnes de 120 g, queijo em dobro e bacon crocante.', preco: 3900, destaque: true, arte: i.lanche(ROSA, ['queijo', 'carne', 'bacon', 'queijo', 'carne']), grupos: [extras, molhos] },
      { nome: 'X-Tudo da casa', descricao: 'Carne, ovo, bacon, queijo, alface, tomate e milho. Venha com fome.', preco: 3600, arte: i.lanche(VERDE, ['alface', 'tomate', 'ovo', 'bacon', 'queijo', 'carne']), grupos: [extras, molhos] },
      { nome: 'Frango crocante', descricao: 'Frango empanado, cebola roxa e maionese da casa no pão australiano.', preco: 3200, arte: i.lanche(AZUL, ['alface', 'cebola', 'molho', 'frango'], 'australiano'), grupos: [extras, molhos] },
      { nome: 'Dog do Zé', descricao: 'Salsicha grelhada, purê, vinagrete e mostarda.', preco: 1900, arte: i.hotdog(VERDE), grupos: [molhos] },
    ] },
    { nome: 'Acompanhamentos', itens: [
      { nome: 'Batata frita', descricao: 'Porção sequinha para dividir. Ou não.', preco: 1800, arte: i.fritas(AMARELO), eixos: [{ nome: 'Tamanho', valores: ['Média', 'Grande'] }], estoque: () => 0 },
      { nome: 'Batata com cheddar e bacon', descricao: 'A mesma batata, coberta com cheddar cremoso e bacon.', preco: 2700, destaque: true, arte: i.fritas(ROSA, 'cheddar') },
    ] },
    { nome: 'Bebidas', itens: [
      { nome: 'Refrigerante lata', descricao: '350 ml, bem gelado.', preco: 700, arte: i.copo(AZUL, '#C8102E', 'lata'), eixos: [{ nome: 'Sabor', valores: ['Cola', 'Cola zero', 'Guaraná', 'Laranja'] }] },
      { nome: 'Chá gelado de limão', descricao: 'Feito na casa, 500 ml.', preco: 1100, arte: i.copo(AMARELO, '#A8501C', 'suco') },
      { nome: 'Milk-shake de morango', descricao: '400 ml, com chantilly e cereja.', preco: 1900, arte: i.copo(ROSA, '#EF6A78', 'shake') },
    ] },
    { nome: 'Sobremesas', itens: [
      { nome: 'Brownie com sorvete', descricao: 'Brownie morno, sorvete de creme e calda de chocolate.', preco: 2100, arte: i.brownie(AZUL) },
    ] },
  ],
  areas: [
    { nome: 'Centro', tipo: 'bairro', cidade: 'Canoas', bairros: ['Centro', 'Marechal Rondon'], taxa: 700, prazo: '30 a 45 min', minimo: 2000 },
    { nome: 'Bairros próximos', tipo: 'bairro', cidade: 'Canoas', bairros: ['Nossa Senhora das Graças', 'Niterói', 'Harmonia', 'Mathias Velho', 'Igara'], taxa: 1100, prazo: '45 a 60 min', minimo: 3000 },
  ],
  regras: [
    { tipo: 'preco_item', nome: 'Terça do X-Salada', doProduto: 'X-Salada', dias: [2], descontoTipo: 'preco', descontoValor: 2400 },
    { tipo: 'preco_item', nome: 'Preço de estreia', doProduto: 'Zé Duplo', descontoTipo: 'preco', descontoValor: 3400 },
    { tipo: 'cupom', nome: 'Boas-vindas', codigo: 'BEMVINDO10', descontoTipo: 'percentual', descontoValor: 10, limiteCliente: 1 },
    { tipo: 'entrega_gratis', nome: 'Entrega grátis no Centro', daArea: 'Centro', minimo: 8000 },
    { tipo: 'condicao_pagamento', nome: 'Crédito em até 3x', minimo: 15000, pagamento: { metodo: 'credito', parcelas: 3, somenteAcima: false } },
  ],
}

const G = ['#DCEAF5', '#F4E3D7', '#E3EFE6', '#FBE7C6']
const tam = (v = ['P', 'M', 'G', 'GG']) => ({ nome: 'Tamanho', valores: v })
const cor = (...v: string[]) => ({ nome: 'Cor', valores: v })
const variado = (o: Record<string, string>) => ({ P: 3, M: 6, G: 4, GG: 0, '36': 2, '38': 5, '40': 5, '42': 3, '44': 0 })[o.Tamanho] ?? 5
const presente = { nome: 'Embalagem', minimo: 0, maximo: 1, itens: [['Embrulho para presente', 800]] as [string, number][] }

export const MODA: LojaDemo = {
  categorias: [
    { nome: 'Novidades', itens: [
      { nome: 'Vestido Poá', descricao: 'Viscose leve, alças ajustáveis e saia rodada. Comprimento midi.', preco: 21900, destaque: true, arte: i.noVaral(G[3], 'vestido', '#E4572E', '#FFF3EC'), eixos: [tam()], estoque: variado, grupos: [presente] },
      { nome: 'Jaqueta jeans', descricao: 'Jeans 100% algodão, bolsos com lapela e botões dourados.', preco: 28900, destaque: true, arte: i.noVaral(G[2], 'jaqueta', '#4A6FB5', '#F2B705'), eixos: [tam()], estoque: variado, grupos: [presente] },
      { nome: 'Saia plissada', descricao: 'Cintura alta com elástico atrás. Tecido que não amassa na mala.', preco: 15900, arte: i.noVaral(G[1], 'saia', '#1F7A5C', '#CFEBDD'), eixos: [tam(['P', 'M', 'G'])], estoque: variado, grupos: [presente] },
    ] },
    { nome: 'Partes de cima', itens: [
      { nome: 'Camiseta Onda', descricao: 'Algodão penteado, modelagem reta e estampa em silk.', preco: 7900, destaque: true, arte: i.noVaral(G[0], 'camiseta', '#F2B705', '#27408B'), eixos: [tam(), cor('Amarela', 'Branca')], estoque: variado },
      { nome: 'Camiseta lisa', descricao: 'A básica que combina com tudo. Algodão penteado.', preco: 5900, arte: i.noVaral(G[1], 'camiseta', '#27408B', '-'), eixos: [tam(), cor('Azul', 'Preta', 'Branca')], estoque: variado },
      { nome: 'Camisa Oxford', descricao: 'Colarinho clássico, bolso frontal e botões contrastantes.', preco: 16900, arte: i.noVaral(G[0], 'camisa', '#F4F6FA', '#27408B'), eixos: [tam()], estoque: variado, grupos: [presente] },
      { nome: 'Moletom canguru', descricao: 'Flanelado por dentro, com capuz forrado.', preco: 18900, arte: i.noVaral(G[2], 'moletom', '#E4572E', '#FFF3EC'), eixos: [tam()], estoque: variado },
    ] },
    { nome: 'Calças', itens: [
      { nome: 'Calça jeans reta', descricao: 'Jeans com 2% de elastano, cintura média e perna reta.', preco: 19900, arte: i.noVaral(G[3], 'calca', '#27408B', '#F2B705'), eixos: [tam(['36', '38', '40', '42', '44'])], estoque: variado },
    ] },
    { nome: 'Acessórios', itens: [
      { nome: 'Boné Varal', descricao: 'Aba curva e regulagem em metal. Tamanho único.', preco: 6900, arte: i.noVaral(G[2], 'bone', '#1F7A5C', '#F2B705'), grupos: [presente] },
    ] },
  ],
  areas: [
    { nome: 'Canoas', tipo: 'cidade', cidade: 'Canoas', taxa: 1200, prazo: 'até 1 dia útil' },
    { nome: 'Rio Grande do Sul', tipo: 'uf', ufs: ['RS'], taxa: 2200, prazo: '3 a 5 dias úteis', envio: true },
    { nome: 'Sul e Sudeste', tipo: 'uf', ufs: ['SC', 'PR', 'SP', 'RJ', 'MG', 'ES'], taxa: 3400, prazo: '5 a 9 dias úteis', envio: true },
    { nome: 'Demais estados', tipo: 'uf', ufs: ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'GO', 'MA', 'MT', 'MS', 'PA', 'PB', 'PE', 'PI', 'RN', 'RO', 'RR', 'SE', 'TO'], taxa: null, prazo: '', envio: true },
  ],
  regras: [
    { tipo: 'desconto_valor', nome: '10% acima de R$ 300', minimo: 30000, descontoTipo: 'percentual', descontoValor: 10 },
    { tipo: 'preco_item', nome: 'Básicas em oferta', doProduto: 'Camiseta lisa', descontoTipo: 'preco', descontoValor: 4900 },
    { tipo: 'cupom', nome: 'Primeira compra', codigo: 'PRIMEIRA15', descontoTipo: 'percentual', descontoValor: 15, limiteCliente: 1, soma: false },
    { tipo: 'entrega_gratis', nome: 'Entrega grátis', minimo: 25000 },
    { tipo: 'condicao_pagamento', nome: 'Até 3x no cartão', minimo: 15000, pagamento: { metodo: 'credito', parcelas: 3, somenteAcima: false } },
    { tipo: 'condicao_pagamento', nome: 'Até 6x no cartão', minimo: 40000, pagamento: { metodo: 'credito', parcelas: 6, somenteAcima: false } },
  ],
}

export const RESTAURANTE: LojaDemo = {
  categorias: [
    { nome: 'Entradas', itens: [
      { nome: 'Bolinho de mandioca com carne seca', descricao: 'Seis unidades, com geleia de pimenta.', preco: 3400 },
      { nome: 'Salada da horta', descricao: 'Folhas, tomate, manga, queijo coalho e castanha.', preco: 2900 },
    ] },
    { nome: 'Pratos', itens: [
      { nome: 'Costela no bafo', descricao: 'Oito horas de forno, com mandioca cozida e vinagrete.', preco: 6900, destaque: true, eixos: [{ nome: 'Porção', valores: ['Individual', 'Para dois'] }] },
      { nome: 'Moqueca de peixe', descricao: 'Leite de coco, dendê, pimentão, arroz e pirão.', preco: 7400, destaque: true },
      { nome: 'Risoto de cogumelos', descricao: 'Cogumelos frescos, parmesão e tomilho.', preco: 5800 },
      { nome: 'Prato do dia', descricao: 'Pergunte pelo WhatsApp o que está saindo do fogão.', preco: 3200 },
    ] },
    { nome: 'Sobremesas', itens: [{ nome: 'Pudim de leite', descricao: 'Sem furinhos, com calda de caramelo.', preco: 1600 }, { nome: 'Doce de abóbora com queijo', descricao: 'Feito em tacho.', preco: 1700 }] },
  ],
  areas: [{ nome: 'Centro', tipo: 'bairro', cidade: 'Canoas', bairros: ['Centro'], taxa: 800, prazo: '40 a 60 min', minimo: 3000 }],
  regras: [],
}
