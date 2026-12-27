import { reais } from './dinheiro'
import { mostrarCep, mostrarTelefone } from './texto'
import { type Endereco, type Metodo, NOME_METODO, type TipoPedido } from './tipos'

export type PedidoMensagem = {
  codigo: string; tipo: TipoPedido; clienteNome: string; clienteTelefone: string; endereco: Endereco | null
  metodo: Metodo; parcelas: number; trocoPara: number | null; descontos: { nome: string; valor: number }[]
  entrega: number | null; total: number; observacao: string; prazo: string
  itens: { nome: string; variacao: string; adicionais: { nome: string; quantidade: number }[]; observacao: string; quantidade: number; total: number }[]
}
/** Asteriscos e afins digitados pelo cliente não podem desmontar a formatação da mensagem. */
const seguro = (t: string) => t.replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim()

export function enderecoTexto(e: Endereco) {
  return [`${e.rua}, ${e.numero}${e.complemento ? ` (${e.complemento})` : ''}`, e.bairro, `${e.cidade}/${e.uf}`, e.cep && `CEP ${mostrarCep(e.cep)}`].filter(Boolean).join(' - ')
}
export function pagamentoTexto(p: Pick<PedidoMensagem, 'metodo' | 'parcelas' | 'trocoPara'>) {
  let t = NOME_METODO[p.metodo]
  if (p.parcelas > 1) t += ` em ${p.parcelas}x`
  if (p.metodo === 'dinheiro') t += p.trocoPara ? `, troco para ${reais(p.trocoPara)}` : ', sem troco'
  return t
}

export function mensagemDoPedido(loja: string, p: PedidoMensagem, link: string) {
  const longo = p.itens.length > 15
  const itens = longo
    ? [`${p.itens.reduce((s, i) => s + i.quantidade, 0)} itens (lista completa no link abaixo)`]
    : p.itens.flatMap((i) => [
        `${i.quantidade}x ${seguro(i.nome)}${i.variacao ? ` (${seguro(i.variacao)})` : ''} - ${reais(i.total)}`,
        ...i.adicionais.map((a) => `   + ${a.quantidade > 1 ? `${a.quantidade}x ` : ''}${seguro(a.nome)}`),
        ...(i.observacao ? [`   Obs.: ${seguro(i.observacao)}`] : []),
      ])
  const recebimento = { entrega: 'Entrega', envio: 'Envio', retirada: 'Retirada na loja' }[p.tipo]
  return [
    `*Pedido #${p.codigo} - ${seguro(loja)}*`, '',
    ...itens, '',
    ...p.descontos.map((d) => `${seguro(d.nome)}: -${reais(d.valor)}`),
    ...(p.tipo === 'retirada' ? [] : [`${recebimento}: ${p.entrega == null ? 'a combinar' : p.entrega === 0 ? 'grátis' : reais(p.entrega)}`]),
    `*Total: ${reais(p.total)}${p.tipo !== 'retirada' && p.entrega == null ? ' + envio a combinar' : ''}*`, '',
    `Pagamento: ${pagamentoTexto(p)}`,
    p.endereco ? `${recebimento}: ${seguro(enderecoTexto(p.endereco))}` : recebimento,
    ...(p.endereco?.referencia ? [`Referência: ${seguro(p.endereco.referencia)}`] : []),
    `Cliente: ${seguro(p.clienteNome)}, ${mostrarTelefone(p.clienteTelefone)}`,
    ...(p.observacao ? [`Observação: ${seguro(p.observacao)}`] : []), '',
    `Acompanhar: ${link}`,
  ].join('\n')
}
/** Sem número cadastrado, o WhatsApp abre a lista de contatos: útil nas lojas de demonstração. */
export const linkWhatsapp = (numero: string, texto?: string) => `https://wa.me/${numero ? `55${numero}` : ''}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
