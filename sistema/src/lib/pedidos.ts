import { z } from 'zod'
import { comLoja, comoSistema, type Tx } from './banco/conexao'
import { calcular, type Calculo } from './calculo'
import { reais } from './dinheiro'
import { acharArea } from './entrega'
import { momentoNaLoja, situacaoHorario } from './horario'
import { novoCodigo, novoToken } from './seguranca'
import { type Autor, encerrado, podeMudar, SEM_VENDA, type Status } from './status'
import { digitos, telefoneBr } from './texto'
import type { Endereco, Metodo, Regra, TipoPedido } from './tipos'
import { lerTudo, regraDe } from './vitrine'

const texto = (max: number) => z.string().trim().max(max)
export const esquemaEndereco = z.object({
  cep: z.string().transform(digitos).refine((c) => c.length === 8 || c === '', 'CEP inválido'),
  rua: texto(120).min(1), numero: texto(20).min(1), complemento: texto(80), bairro: texto(80).min(1), cidade: texto(80).min(1),
  uf: z.string().trim().toUpperCase().length(2), referencia: texto(160),
})
export const esquemaPedido = z.object({
  chave: z.string().min(16).max(64),
  itens: z.array(z.object({
    produtoId: z.uuid(), variacaoId: z.uuid().nullable(), quantidade: z.int().min(1).max(99), observacao: texto(200),
    adicionais: z.array(z.object({ id: z.string().max(64), quantidade: z.int().min(1).max(20) })).max(50),
  })).min(1).max(60),
  cupom: texto(30).nullable(),
  tipo: z.enum(['entrega', 'retirada']),
  nome: texto(80).min(2), telefone: z.string().max(30),
  endereco: esquemaEndereco.nullable(),
  metodo: z.enum(['dinheiro', 'debito', 'credito', 'pix']), parcelas: z.int().min(1).max(24),
  trocoPara: z.int().min(0).nullable(), observacao: texto(300), totalVisto: z.int(),
})
export type EntradaPedido = z.input<typeof esquemaPedido>
export type RespostaPedido =
  | { ok: true; token: string }
  | { ok: false; erro: string; mudou?: { total: number; antes: number } }

class Recusa extends Error {
  constructor(m: string, readonly mudou?: { total: number; antes: number }) { super(m) }
}

export async function buscarCupom(t: Tx, codigo: string, telefone: string | null, travar = false): Promise<{ regra: Regra; usos: { total: number; cliente: number } } | null> {
  const [r] = await t.q(`select to_jsonb(r) r from app.regras r where tipo = 'cupom' and codigo = $1 and ativa ${travar ? 'for update' : ''}`, [codigo.trim().toUpperCase()])
  if (!r) return null
  const [u] = await t.q(`select count(*)::int total, count(*) filter (where cliente_telefone = $2)::int cliente from app.pedidos
    where cupom_id = $1 and status <> all ($3::text[])`, [r.r.id, telefone ?? '', SEM_VENDA])
  return { regra: regraDe(r.r), usos: { total: u.total, cliente: u.cliente } }
}

export async function criarPedido(lojaId: string, bruto: unknown, contaId: string | null = null, agora = new Date()): Promise<RespostaPedido> {
  const lido = esquemaPedido.safeParse(bruto)
  if (!lido.success) return { ok: false, erro: 'Confira os dados do pedido e tente de novo.' }
  const e = lido.data
  try {
    return await comLoja(lojaId, async (t) => {
      // Trava por loja e chave: o toque duplo espera o primeiro terminar e recebe o mesmo pedido.
      await t.q('select pg_advisory_xact_lock(hashtextextended($1, 0))', [`${lojaId}:${e.chave}`])
      const [ja] = await t.q('select token from app.pedidos where chave = $1', [e.chave])
      if (ja) return { ok: true, token: ja.token }

      const telefone = telefoneBr(e.telefone)
      if (!telefone) throw new Recusa('Confira o telefone: informe o DDD e o número.')
      const [bloqueado] = await t.q('select 1 from app.bloqueados where telefone = $1', [telefone])
      if (bloqueado) throw new Recusa('Não foi possível enviar este pedido. Fale direto com a loja.')

      await expirarPedidos(t)
      const { loja, produtos, areas, regras } = await lerTudo(t)
      const momento = momentoNaLoja(loja.fuso, agora)
      if (loja.suspensa) throw new Recusa('Esta loja está temporariamente indisponível.')
      if (loja.pausada) throw new Recusa('A loja pausou os pedidos por alguns instantes. Tente de novo em breve.')
      const horario = situacaoHorario(loja.horarios, momento)
      if (!horario.aberta && !loja.aceitaForaHorario) throw new Recusa(`A loja está fechada. ${horario.texto}.`)

      const itens = e.itens.map((i) => {
        const p = produtos.find((x) => x.id === i.produtoId && x.ativo)
        if (!p) throw new Recusa('Um item da sacola não está mais à venda. Remova-o para continuar.')
        const v = i.variacaoId ? p.variacoes.find((x) => x.id === i.variacaoId) : null
        if (p.variacoes.length && !v) throw new Recusa(`Escolha de novo as opções de ${p.nome}.`)
        if (p.esgotado || v?.esgotado) throw new Recusa(`${p.nome} esgotou. Remova-o da sacola para continuar.`)
        const adicionais = i.adicionais.map((a) => {
          const g = p.grupos.find((x) => x.itens.some((y) => y.id === a.id))
          const item = g?.itens.find((y) => y.id === a.id)
          if (!g || !item || item.esgotado) throw new Recusa(`Um adicional de ${p.nome} não está mais disponível. Escolha de novo.`)
          return { id: a.id, grupo: g.id, nome: item.nome, preco: item.preco, quantidade: a.quantidade }
        })
        for (const g of p.grupos) {
          const n = adicionais.filter((a) => a.grupo === g.id).reduce((s, a) => s + a.quantidade, 0)
          if (n < g.minimo || n > g.maximo) throw new Recusa(`Revise "${g.nome}" em ${p.nome}.`)
        }
        return { i, p, v, adicionais, valorAdicionais: adicionais.reduce((s, a) => s + a.preco * a.quantidade, 0) }
      })

      let area = null
      if (e.tipo === 'entrega') {
        if (!loja.entregaAtiva) throw new Recusa('A loja não está fazendo entregas. Escolha a retirada.')
        if (!e.endereco) throw new Recusa('Informe o endereço de entrega.')
        area = acharArea(areas, e.endereco)
        if (!area) throw new Recusa(`A loja não entrega neste endereço.${loja.retiradaAtiva ? ' Você pode escolher a retirada.' : ''}`)
      } else if (!loja.retiradaAtiva) throw new Recusa('A loja não está aceitando retirada.')

      const cupom = e.cupom ? await buscarCupom(t, e.cupom, telefone, true) : null
      if (e.cupom && !cupom) throw new Recusa('Este cupom não existe mais. Remova-o para continuar.')
      const c: Calculo = calcular({
        itens: itens.map((x) => ({ produtoId: x.p.id, categoriaId: x.p.categoriaId, preco: x.v?.preco ?? x.p.preco, adicionais: x.valorAdicionais, quantidade: x.i.quantidade })),
        regras, cupom: cupom?.regra, usosCupom: cupom?.usos, entrega: area && { areaId: area.id, taxa: area.taxa },
        metodos: { ...loja.pagamentos[e.tipo], pix: loja.pagamentos[e.tipo].pix && loja.temPix }, momento,
      })
      if (area && c.subtotal < area.minimo) throw new Recusa(`O pedido mínimo para ${area.nome} é ${reais(area.minimo)}.`)
      if (c.total !== e.totalVisto) throw new Recusa('Os valores mudaram desde que você montou a sacola.', { total: c.total, antes: e.totalVisto })
      const pag = c.pagamentos.find((p) => p.metodo === e.metodo)
      if (!pag?.liberado) throw new Recusa(pag?.dica ? `${pag.dica}.` : 'Esta forma de pagamento não está disponível.')
      if (e.parcelas > pag.parcelas) throw new Recusa('Este número de parcelas não está disponível para o valor do pedido.')
      if (e.metodo === 'dinheiro' && e.trocoPara != null && e.trocoPara < c.total) throw new Recusa('O valor para troco é menor que o total.')

      for (const { i, p, v } of itens) {
        const alvo = v ? { tab: 'variacoes', id: v.id, tem: v.estoque } : { tab: 'produtos', id: p.id, tem: p.estoque }
        if (alvo.tem == null) continue
        // A condição no próprio update impede vender a mesma peça duas vezes.
        const [ok] = await t.q(`update app.${alvo.tab} set estoque = estoque - $2 where id = $1 and estoque >= $2 returning estoque`, [alvo.id, i.quantidade])
        if (!ok) throw new Recusa(`Não há estoque suficiente de ${p.nome}${v ? ` (${Object.values(v.opcoes).join(', ')})` : ''}.`)
      }

      const tipo: TipoPedido = e.tipo === 'retirada' ? 'retirada' : area!.envio ? 'envio' : 'entrega'
      const token = novoToken()
      let id: string | undefined
      for (let n = 0; !id && n < 20; n++) {
        const [novo] = await t.q(`insert into app.pedidos (loja_id, codigo, token, chave, tipo, cliente_nome, cliente_telefone, conta_id, endereco, area_nome, prazo,
            metodo, parcelas, troco_para, subtotal, descontos, desconto, cupom_id, cupom_codigo, entrega, total, observacao, expira_em, criado_em)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16::jsonb,$17,$18,$19,$20,$21,$22,$23,$24)
          on conflict (loja_id, codigo) do nothing returning id`,
          [lojaId, novoCodigo(), token, e.chave, tipo, e.nome, telefone, contaId, area ? JSON.stringify(e.endereco) : null, area?.nome ?? null, area?.prazo ?? '',
            e.metodo, e.parcelas, e.metodo === 'dinheiro' ? e.trocoPara : null, c.subtotal, JSON.stringify(c.descontos), c.desconto,
            c.cupom?.aplicado ? cupom!.regra.id : null, c.cupom?.aplicado ? c.cupom.codigo : null, c.entrega ? c.entrega.valor : tipo === 'retirada' ? 0 : null, c.total, e.observacao,
            new Date(agora.getTime() + loja.expiraHoras * 3600_000), agora])
        id = novo?.id
      }
      if (!id) throw new Error('Não foi possível gerar o código do pedido.')
      for (const [n, x] of itens.entries())
        await t.q(`insert into app.pedido_itens (loja_id, pedido_id, produto_id, variacao_id, nome, variacao, adicionais, observacao, quantidade, preco_original, preco_unit, total, ordem)
          values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13)`,
          [lojaId, id, x.p.id, x.v?.id ?? null, x.p.nome, x.v ? Object.values(x.v.opcoes).join(', ') : '',
            JSON.stringify(x.adicionais.map((a) => ({ nome: a.nome, preco: a.preco, quantidade: a.quantidade }))), x.p.permiteObs ? x.i.observacao : '',
            x.i.quantidade, c.linhas[n].precoOriginal, c.linhas[n].precoUnit, c.linhas[n].total, n])
      await evento(t, lojaId, id, 'recebido', 'Cliente')
      return { ok: true, token }
    })
  } catch (err) {
    if (err instanceof Recusa) return { ok: false, erro: err.message, mudou: err.mudou }
    throw err
  }
}

const evento = (t: Tx, lojaId: string, pedidoId: string, status: string, autor: string, detalhe = '') =>
  t.q('insert into app.pedido_eventos (loja_id, pedido_id, status, autor, detalhe) values ($1,$2,$3,$4,$5)', [lojaId, pedidoId, status, autor, detalhe])

async function devolverEstoque(t: Tx, pedidoId: string) {
  await t.q(`update app.variacoes v set estoque = estoque + i.q from (select variacao_id, sum(quantidade)::int q from app.pedido_itens where pedido_id = $1 group by 1) i
    where v.id = i.variacao_id and v.estoque is not null`, [pedidoId])
  await t.q(`update app.produtos p set estoque = estoque + i.q from (select produto_id, sum(quantidade)::int q from app.pedido_itens where pedido_id = $1 and variacao_id is null group by 1) i
    where p.id = i.produto_id and p.estoque is not null`, [pedidoId])
}

/** Encerra pedidos que a loja não respondeu e devolve o estoque. */
export async function expirarPedidos(t: Tx) {
  const vencidos = await t.q(`update app.pedidos set status = 'expirado', atualizado_em = now() where status = 'recebido' and expira_em < now() returning id, loja_id`)
  for (const v of vencidos) {
    await devolverEstoque(t, v.id)
    await evento(t, v.loja_id, v.id, 'expirado', 'Sistema')
  }
}

export type Pedido = {
  id: string; codigo: string; token: string; status: Status; tipo: TipoPedido; clienteNome: string; clienteTelefone: string; endereco: Endereco | null
  areaNome: string | null; prazo: string; metodo: Metodo; parcelas: number; trocoPara: number | null; subtotal: number; descontos: { nome: string; valor: number }[]
  desconto: number; cupomCodigo: string | null; entrega: number | null; total: number; pagoEm: string | null; devolvidoEm: string | null; observacao: string
  rastreio: string; motivo: string; alerta: string; entregadorToken: string | null; criadoEm: string; atualizadoEm: string
  itens: { id: string; produtoId: string | null; nome: string; variacao: string; adicionais: { nome: string; preco: number; quantidade: number }[]; observacao: string; quantidade: number; precoOriginal: number; precoUnit: number; total: number }[]
  eventos: { status: string; autor: string; detalhe: string; criadoEm: string }[]
}
const SELECIONAR = `select to_jsonb(p) p,
  (select coalesce(jsonb_agg(to_jsonb(i) order by i.ordem), '[]') from app.pedido_itens i where i.pedido_id = p.id) itens,
  (select coalesce(jsonb_agg(to_jsonb(e) order by e.id), '[]') from app.pedido_eventos e where e.pedido_id = p.id) eventos from app.pedidos p `
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pedidoDe = ({ p, itens, eventos }: any): Pedido => ({
  id: p.id, codigo: p.codigo, token: p.token, status: p.status, tipo: p.tipo, clienteNome: p.cliente_nome, clienteTelefone: p.cliente_telefone, endereco: p.endereco,
  areaNome: p.area_nome, prazo: p.prazo, metodo: p.metodo, parcelas: p.parcelas, trocoPara: p.troco_para, subtotal: p.subtotal, descontos: p.descontos, desconto: p.desconto,
  cupomCodigo: p.cupom_codigo, entrega: p.entrega, total: p.total, pagoEm: p.pago_em, devolvidoEm: p.devolvido_em, observacao: p.observacao, rastreio: p.rastreio, motivo: p.motivo,
  alerta: p.alerta, entregadorToken: p.entregador_token, criadoEm: p.criado_em, atualizadoEm: p.atualizado_em,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  itens: itens.map((i: any) => ({ id: i.id, produtoId: i.produto_id, nome: i.nome, variacao: i.variacao, adicionais: i.adicionais, observacao: i.observacao, quantidade: i.quantidade, precoOriginal: i.preco_original, precoUnit: i.preco_unit, total: i.total })),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  eventos: eventos.map((e: any) => ({ status: e.status, autor: e.autor, detalhe: e.detalhe, criadoEm: e.criado_em })),
})

/** Localiza a loja pelo código secreto e só então lê o pedido, já dentro dela. */
export async function pedidoPorToken(campo: 'token' | 'entregador_token', token: string): Promise<{ lojaId: string; pedido: Pedido } | null> {
  const [dono] = await comoSistema((t) => t.q(`select loja_id from app.pedidos where ${campo} = $1`, [token]))
  if (!dono) return null
  return comLoja(dono.loja_id, async (t) => {
    await expirarPedidos(t)
    const [r] = await t.q(`${SELECIONAR} where p.${campo} = $1`, [token])
    return r ? { lojaId: dono.loja_id, pedido: pedidoDe(r) } : null
  })
}
export async function listarPedidos(lojaId: string, f: { abertos?: boolean; busca?: string; contaId?: string; limite?: number } = {}): Promise<Pedido[]> {
  return comLoja(lojaId, async (t) => {
    await expirarPedidos(t)
    const b = f.busca?.trim().replace(/^#/, '') ?? ''
    const linhas = await t.q(`${SELECIONAR}
      where ($1::boolean is null or (p.status not in ('concluido','recusado','cancelado','expirado')) = $1)
        and ($2 = '' or p.codigo = upper($2) or p.cliente_nome ilike '%' || $2 || '%' or ($3 <> '' and p.cliente_telefone like '%' || $3 || '%'))
        and ($4::uuid is null or p.conta_id = $4)
      order by p.criado_em desc limit $5`, [f.abertos ?? null, b, digitos(b), f.contaId ?? null, f.limite ?? 200])
    return linhas.map(pedidoDe)
  })
}

export type Mudanca = { para: Status; motivo?: string; rastreio?: string; recebeu?: boolean }
export async function mudarStatus(lojaId: string, pedidoId: string, m: Mudanca, autor: Autor, nome: string): Promise<{ ok: boolean; erro?: string }> {
  return comLoja(lojaId, async (t) => {
    const [p] = await t.q('select id, status, tipo, metodo, pago_em from app.pedidos where id = $1 for update', [pedidoId])
    if (!p) return { ok: false, erro: 'Pedido não encontrado.' }
    if (p.status === m.para) return { ok: true }
    if (!podeMudar(p.tipo, p.status, m.para, autor)) return { ok: false, erro: 'O pedido já mudou de status. Atualize a página.' }
    if (SEM_VENDA.includes(m.para)) await devolverEstoque(t, p.id)
    await t.q(`update app.pedidos set status = $2, motivo = case when $3 <> '' then $3 else motivo end, rastreio = case when $4 <> '' then $4 else rastreio end,
        pago_em = case when $5 then coalesce(pago_em, now()) else pago_em end, alerta = case when $2 = 'concluido' then '' else alerta end, atualizado_em = now() where id = $1`,
      [p.id, m.para, m.motivo?.trim().slice(0, 200) ?? '', m.rastreio?.trim().slice(0, 60) ?? '', !!m.recebeu])
    await evento(t, lojaId, p.id, m.para, nome, m.motivo ?? m.rastreio ?? '')
    return { ok: true }
  })
}
export async function avisarProblema(lojaId: string, pedidoId: string, motivo: string) {
  await comLoja(lojaId, async (t) => {
    const [p] = await t.q('select status from app.pedidos where id = $1 for update', [pedidoId])
    if (!p || encerrado(p.status)) return
    await t.q('update app.pedidos set alerta = $2, atualizado_em = now() where id = $1', [pedidoId, motivo.trim().slice(0, 200) || 'Sem detalhes'])
    await evento(t, lojaId, pedidoId, 'problema', 'Entregador', motivo.trim().slice(0, 200))
  })
}
export async function ajustarPedido(lojaId: string, pedidoId: string, acao: 'pago' | 'nao_pago' | 'devolvido' | 'resolver_alerta' | 'link_entregador' | 'cancelar_link', autor: string): Promise<string | null> {
  return comLoja(lojaId, async (t) => {
    const token = novoToken()
    const acoes = {
      pago: 'pago_em = coalesce(pago_em, now())', nao_pago: 'pago_em = null', devolvido: 'devolvido_em = now()', resolver_alerta: `alerta = ''`,
      link_entregador: 'entregador_token = coalesce(entregador_token, $2)', cancelar_link: 'entregador_token = null',
    }
    if (!Object.hasOwn(acoes, acao)) return null
    const sql = acoes[acao]
    const [r] = await t.q(`update app.pedidos set ${sql}, atualizado_em = now() where id = $1 ${acao === 'link_entregador' ? '' : 'and $2::text is not null'} returning entregador_token`, [pedidoId, token])
    if (r && !['link_entregador', 'resolver_alerta'].includes(acao)) await evento(t, lojaId, pedidoId, acao, autor)
    return r?.entregador_token ?? null
  })
}
