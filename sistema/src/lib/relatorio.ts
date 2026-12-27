import type { Tx } from './banco/conexao'
import { somarDias } from './horario'
import type { Metodo } from './tipos'

/** Venda é pedido aceito pela loja. Recusados, cancelados, expirados e sem resposta ficam de fora. */
const VENDA = `status not in ('recebido','recusado','cancelado','expirado')`
/** O período é contado no horário da loja, e o filtro por intervalo aproveita o índice de data. */
const PERIODO = `criado_em >= ($2::date::timestamp at time zone $1) and criado_em < (($3::date + 1)::timestamp at time zone $1)`

export type Resumo = { vendas: number; pedidos: number; perdidos: number }
export type Relatorio = {
  resumo: Resumo; dias: { dia: string; pedidos: number; total: number }[]; horas: { hora: number; pedidos: number }[]
  produtos: { nome: string; quantidade: number; total: number }[]; cupons: { codigo: string; usos: number; desconto: number; total: number }[]; pagamentos: { metodo: Metodo; pedidos: number; total: number }[]
}
export async function resumir(t: Tx, fuso: string, de: string, ate: string): Promise<Resumo> {
  const [r] = await t.q<Resumo>(`select coalesce(sum(total) filter (where ${VENDA}), 0)::float8 vendas, count(*) filter (where ${VENDA})::int pedidos, count(*) filter (where status in ('recusado','cancelado','expirado'))::int perdidos from app.pedidos where ${PERIODO}`, [fuso, de, ate])
  return r
}
/** Período anterior do mesmo tamanho. Nulo se a loja começou no meio dele: comparar com dias vazios daria uma alta falsa. */
export async function resumirAnterior(t: Tx, fuso: string, de: string, ate: string): Promise<Resumo | null> {
  const n = Math.round((Date.parse(ate) - Date.parse(de)) / 86400_000) + 1
  const inicio = somarDias(de, -n)
  const [x] = await t.q<{ completo: boolean }>(`select coalesce(min(criado_em) < (($2::date + 1)::timestamp at time zone $1), false) completo from app.pedidos`, [fuso, inicio])
  return x.completo ? resumir(t, fuso, inicio, somarDias(de, -1)) : null
}
export async function relatorio(t: Tx, fuso: string, de: string, ate: string): Promise<Relatorio> {
  const p = [fuso, de, ate]
  const base = `from app.pedidos where ${PERIODO} and ${VENDA}`
  return {
    resumo: await resumir(t, fuso, de, ate),
    dias: await t.q(`select d::date::text dia, coalesce(x.pedidos, 0)::int pedidos, coalesce(x.total, 0)::float8 total from generate_series($2::date, $3::date, interval '1 day') d
      left join (select (criado_em at time zone $1)::date dia, count(*) pedidos, sum(total) total ${base} group by 1) x on x.dia = d::date order by d`, p),
    horas: await t.q(`select extract(hour from criado_em at time zone $1)::int hora, count(*)::int pedidos ${base} group by 1 order by 1`, p),
    produtos: await t.q(`select i.nome, sum(i.quantidade)::int quantidade, sum(i.total)::float8 total from app.pedido_itens i where i.pedido_id in (select id ${base}) group by i.nome order by 2 desc, 3 desc limit 10`, p),
    cupons: await t.q(`select cupom_codigo codigo, count(*)::int usos, coalesce(sum((select sum((d->>'valor')::int) from jsonb_array_elements(descontos) d where d->>'nome' = 'Cupom ' || cupom_codigo)), 0)::float8 desconto, sum(total)::float8 total ${base} and cupom_codigo is not null group by 1 order by 2 desc limit 20`, p),
    pagamentos: await t.q(`select metodo, count(*)::int pedidos, sum(total)::float8 total ${base} group by 1 order by 3 desc`, p),
  }
}

/** Planilhas executam células que começam com estes sinais. O apóstrofo faz virar texto. */
const celula = (v: unknown) => { const t = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"` }
const valor = (c: number | null) => (c == null ? '' : (c / 100).toFixed(2).replace('.', ','))
export async function exportarPedidos(t: Tx, fuso: string, de: string, ate: string): Promise<string> {
  const linhas = await t.q(`select codigo, to_char(criado_em at time zone $1, 'DD/MM/YYYY HH24:MI') quando, status, tipo, cliente_nome, cliente_telefone, area_nome, metodo, parcelas, subtotal, desconto, cupom_codigo, entrega, total, pago_em is not null pago,
    (select string_agg(quantidade || 'x ' || nome || case when variacao <> '' then ' (' || variacao || ')' else '' end, ', ' order by ordem) from app.pedido_itens where pedido_id = p.id) itens from app.pedidos p where ${PERIODO} order by criado_em`, [fuso, de, ate])
  const cab = ['Código', 'Data', 'Situação', 'Recebimento', 'Cliente', 'Telefone', 'Área', 'Pagamento', 'Parcelas', 'Itens', 'Produtos', 'Desconto', 'Cupom', 'Entrega', 'Total', 'Pago']
  const corpo = linhas.map((l) => [celula(l.codigo), celula(l.quando), celula(l.status), celula(l.tipo), celula(l.cliente_nome), celula(l.cliente_telefone), celula(l.area_nome), celula(l.metodo), l.parcelas, celula(l.itens), valor(l.subtotal), valor(l.desconto), celula(l.cupom_codigo), valor(l.entrega), valor(l.total), l.pago ? 'sim' : 'não'].join(';'))
  return `\ufeff${[cab.join(';'), ...corpo].join('\r\n')}\r\n`
}
