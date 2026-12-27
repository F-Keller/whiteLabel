export type Segmento = 'lancheria' | 'restaurante' | 'moda'
export type Metodo = 'dinheiro' | 'debito' | 'credito' | 'pix'
export type Papel = 'dono' | 'atendente'
export type TipoPedido = 'entrega' | 'retirada' | 'envio'

export type EstiloCartao = 'lista' | 'grade' | 'cardapio'
export type FonteId = 'lanche' | 'bistro' | 'moda' | 'limpa' | 'feira'
export type Tema = { primaria: string; fundo: string; fonte: FonteId; cartao: EstiloCartao; cantos: number }

export type Horario = { dia: number; abre: string; fecha: string }
export type Pagamentos = Record<'entrega' | 'retirada', Record<Metodo, boolean>>
export type Empresa = { razao?: string; cnpj?: string; endereco?: string; cidade?: string; uf?: string }
export type Pix = { ativo: boolean; chave: string; nome: string; cidade: string }
export type Textos = { aviso?: string }
export type Politicas = { trocas?: string; privacidade?: string }

export type Eixo = { nome: string; valores: string[] }
export type Variacao = { id: string; opcoes: Record<string, string>; preco: number | null; estoque: number | null; esgotado: boolean }
export type Adicional = { id: string; nome: string; preco: number; esgotado?: boolean }
export type Grupo = { id: string; nome: string; minimo: number; maximo: number; itens: Adicional[] }
export type Produto = {
  id: string; categoriaId: string; nome: string; descricao: string; preco: number; imagem: string | null
  destaque: boolean; ativo: boolean; esgotado: boolean; estoque: number | null; permiteObs: boolean
  eixos: Eixo[]; variacoes: Variacao[]; grupos: Grupo[]
}
export type Categoria = { id: string; nome: string }

export type Area = {
  id: string; nome: string; tipo: 'bairro' | 'cep' | 'cidade' | 'uf'; cidade: string; bairros: string[]; ufs: string[]
  cepIni: string; cepFim: string; taxa: number | null; prazo: string; minimo: number; envio: boolean; ativa: boolean
}

export type TipoRegra = 'preco_item' | 'desconto_valor' | 'cupom' | 'entrega_gratis' | 'condicao_pagamento'
export type Regra = {
  id: string; tipo: TipoRegra; nome: string; codigo: string | null; ativa: boolean
  inicio: string | null; fim: string | null; dias: number[]; horaIni: string | null; horaFim: string | null
  minimo: number; produtos: string[]; categorias: string[]; areas: string[]
  descontoTipo: 'percentual' | 'valor' | 'preco' | 'entrega' | null; descontoValor: number; soma: boolean
  limiteTotal: number | null; limiteCliente: number | null
  pagamento: { metodo: Metodo; parcelas: number; somenteAcima: boolean } | null
}

export type Endereco = {
  cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string; referencia: string
}

export type LojaPublica = {
  id: string; slug: string; nome: string; descricao: string; segmento: Segmento
  logo: string | null; capa: string | null; banners: string[]; tema: Tema; textos: Textos
  whatsapp: string; telefone: string; email: string; empresa: Empresa; temPix: boolean
  pausada: boolean; aceitaForaHorario: boolean; horarios: Horario[]; fuso: string
  entregaAtiva: boolean; retiradaAtiva: boolean; pagamentos: Pagamentos
}
export type DadosVitrine = { loja: LojaPublica; categorias: Categoria[]; produtos: Produto[]; areas: Area[]; regras: Regra[] }

export const NOME_METODO: Record<Metodo, string> = {
  dinheiro: 'Dinheiro', debito: 'Cartão de débito', credito: 'Cartão de crédito', pix: 'Pix',
}
