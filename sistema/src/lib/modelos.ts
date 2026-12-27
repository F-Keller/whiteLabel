import type { FonteId, Horario, Pagamentos, Segmento, Tema } from './tipos'

const todos = (abre: string, fecha: string, dias = [0, 1, 2, 3, 4, 5, 6]): Horario[] => dias.map((dia) => ({ dia, abre, fecha }))
const pag = (credito = true): Pagamentos => {
  const m = { dinheiro: true, debito: true, credito, pix: false }
  return { entrega: { ...m }, retirada: { ...m } }
}

type Modelo = { nome: string; tema: Tema; horarios: Horario[]; pagamentos: Pagamentos; foraHorario: boolean; expiraHoras: number; categorias: string[] }
export const MODELOS: Record<Segmento, Modelo> = {
  lancheria: {
    nome: 'Lancheria', tema: { primaria: '#c8102e', fundo: '#fff6dc', fonte: 'lanche', cartao: 'lista', cantos: 18 },
    horarios: todos('18:00', '23:30'), pagamentos: pag(), foraHorario: false, expiraHoras: 24, categorias: ['Lanches', 'Acompanhamentos', 'Bebidas'],
  },
  restaurante: {
    nome: 'Restaurante', tema: { primaria: '#24573f', fundo: '#f4f7f2', fonte: 'bistro', cartao: 'cardapio', cantos: 6 },
    horarios: [...todos('11:30', '14:30'), ...todos('19:00', '23:00', [2, 3, 4, 5, 6])], pagamentos: pag(), foraHorario: false, expiraHoras: 24, categorias: ['Entradas', 'Pratos', 'Sobremesas'],
  },
  moda: {
    nome: 'Moda', tema: { primaria: '#27408b', fundo: '#ffffff', fonte: 'moda', cartao: 'grade', cantos: 4 },
    horarios: todos('09:00', '18:30', [1, 2, 3, 4, 5, 6]), pagamentos: pag(), foraHorario: true, expiraHoras: 72, categorias: ['Novidades', 'Roupas', 'Acessórios'],
  },
}

export const VOCABULARIO: Record<Segmento, { catalogo: string; buscar: string; adicionar: string; item: [string, string]; vazia: string; observacao: string }> = {
  lancheria: { catalogo: 'Cardápio', buscar: 'Buscar no cardápio', adicionar: 'Adicionar', item: ['item', 'itens'], vazia: 'Escolha um lanche para começar.', observacao: 'Ex.: sem cebola, ponto da carne' },
  restaurante: { catalogo: 'Cardápio', buscar: 'Buscar no cardápio', adicionar: 'Adicionar', item: ['item', 'itens'], vazia: 'Escolha um prato para começar.', observacao: 'Ex.: sem coentro, molho à parte' },
  moda: { catalogo: 'Catálogo', buscar: 'Buscar no catálogo', adicionar: 'Adicionar', item: ['peça', 'peças'], vazia: 'Escolha uma peça para começar.', observacao: 'Ex.: embrulhar para presente' },
}

export const FONTES: Record<FonteId, { nome: string; titulo: string; texto: string }> = {
  lanche: { nome: 'Lanchonete', titulo: 'var(--f-lilita)', texto: 'var(--f-figtree)' },
  bistro: { nome: 'Bistrô', titulo: 'var(--f-youngserif)', texto: 'var(--f-karla)' },
  moda: { nome: 'Vitrine', titulo: 'var(--f-familjen)', texto: 'var(--f-familjen)' },
  limpa: { nome: 'Direta', titulo: 'var(--f-figtree)', texto: 'var(--f-figtree)' },
  feira: { nome: 'Feira', titulo: 'var(--f-baloo)', texto: 'var(--f-karla)' },
}

export const POLITICA_TROCAS =
  'Compras feitas a distância podem ser canceladas em até 7 dias corridos após o recebimento, sem precisar explicar o motivo, conforme o art. 49 do Código de Defesa do Consumidor. Para desistir, fale com a loja pelos contatos desta página.\n\nProduto com defeito, errado ou diferente do pedido: avise a loja assim que receber para combinar a troca ou a devolução do valor.'
export const POLITICA_PRIVACIDADE =
  'Usamos seu nome, telefone e endereço apenas para preparar, entregar e dar suporte ao seu pedido. Não vendemos seus dados.\n\nAo tocar em "Enviar pedido no WhatsApp", as informações do pedido são enviadas por você ao WhatsApp da loja. O CEP digitado é consultado no serviço ViaCEP para preencher o endereço.\n\nVocê pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento pelos contatos desta página.'
