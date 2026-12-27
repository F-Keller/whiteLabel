import type { Tx } from '@/lib/banco/conexao'

/** Pedidos antigos inventados, para os relatórios da demonstração terem o que mostrar. Sempre iguais, para não mudarem a cada recriação. */
export async function historicoFicticio(t: Tx, lojaId: string, op: { dias: number; porDia: number; horas: number[]; cupom: string; percentual: number }) {
  let s = [...lojaId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const sorteio = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32 }
  const um = <T,>(l: T[]) => l[Math.floor(sorteio() * l.length)]
  const produtos = await t.q<{ id: string; nome: string; preco: number }>('select p.id, p.nome, p.preco from app.produtos p join app.categorias c on c.id = p.categoria_id where p.loja_id = $1 order by c.ordem, p.ordem', [lojaId])
  const nomes = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Íris', 'João', 'Karen', 'Léo']
  const pedidos: Record<string, unknown>[] = []
  const itens: Record<string, unknown>[] = []
  let n = 0
  for (let d = op.dias; d >= 1; d--) {
    const semana = new Date(Date.now() - d * 86400_000).getUTCDay()
    const quantos = Math.round(op.porDia * (semana === 5 || semana === 6 ? 1.6 : semana === 1 ? 0.6 : 1) * (0.7 + sorteio() * 0.6) * (1 + (op.dias - d) / op.dias / 3))
    for (let i = 0; i < quantos; i++) {
      const c = Math.floor(sorteio() * nomes.length)
      const k = `demo-${n++}`
      let subtotal = 0
      for (let j = 0; j < 1 + Math.floor(sorteio() * 2.4); j++) {
        // Os primeiros do cardápio vendem mais, como na vida real.
        const p = produtos[Math.floor(sorteio() ** 1.8 * produtos.length)]
        const q = sorteio() < 0.25 ? 2 : 1
        subtotal += p.preco * q
        itens.push({ k, produto_id: p.id, nome: p.nome, quantidade: q, preco: p.preco, ordem: j })
      }
      const cupom = sorteio() < 0.12
      const desconto = cupom ? Math.round((subtotal * op.percentual) / 100) : 0
      const entrega = sorteio() < 0.7 ? 700 : 0
      pedidos.push({
        k, codigo: `${'ABCDEFGHJKLMNPQR'[n % 16]}${String(n).padStart(4, '0')}`, status: sorteio() < 0.06 ? 'cancelado' : 'concluido', tipo: entrega ? 'entrega' : 'retirada', nome: `${nomes[c]} (exemplo)`, telefone: `519000000${String(c).padStart(2, '0')}`,
        metodo: um(['pix', 'pix', 'pix', 'credito', 'credito', 'debito', 'dinheiro']), subtotal, desconto, entrega, total: subtotal - desconto + entrega, dias: d, hora: um(op.horas), minuto: Math.floor(sorteio() * 60), cupom,
      })
    }
  }
  await t.q(`insert into app.pedidos (loja_id, codigo, token, chave, status, tipo, cliente_nome, cliente_telefone, endereco, area_nome, metodo, subtotal, descontos, desconto, cupom_codigo, entrega, total, pago_em, expira_em, criado_em, atualizado_em)
    select $1::uuid, codigo, md5(random()::text || k) || md5(random()::text), k, status, tipo, nome, telefone,
      case when tipo = 'entrega' then '{"cep":"","rua":"Rua de exemplo","numero":"100","complemento":"","bairro":"Centro","cidade":"Canoas","uf":"RS","referencia":""}'::jsonb end, case when tipo = 'entrega' then 'Centro' end,
      metodo, subtotal, case when cupom then jsonb_build_array(jsonb_build_object('nome', 'Cupom ' || $3::text, 'valor', desconto)) else '[]'::jsonb end, desconto, case when cupom then $3::text end, entrega, total,
      case when status = 'concluido' then em end, em, em, em + interval '40 minutes'
    from (select *, (((now() at time zone 'America/Sao_Paulo')::date - dias) + make_time(hora, minuto, 0)) at time zone 'America/Sao_Paulo' em
      from jsonb_to_recordset($2::jsonb) x(k text, codigo text, status text, tipo text, nome text, telefone text, metodo text, subtotal int, desconto int, entrega int, total int, dias int, hora int, minuto int, cupom boolean)) y`, [lojaId, JSON.stringify(pedidos), op.cupom])
  await t.q(`insert into app.pedido_itens (loja_id, pedido_id, produto_id, nome, quantidade, preco_original, preco_unit, total, ordem)
    select $1::uuid, p.id, x.produto_id, x.nome, x.quantidade, x.preco, x.preco, x.preco * x.quantidade, x.ordem
    from jsonb_to_recordset($2::jsonb) x(k text, produto_id uuid, nome text, quantidade int, preco int, ordem int) join app.pedidos p on p.loja_id = $1::uuid and p.chave = x.k`, [lojaId, JSON.stringify(itens)])
  await t.q(`insert into app.pedido_eventos (loja_id, pedido_id, status, autor, criado_em) select loja_id, id, status, 'Demonstração', atualizado_em from app.pedidos where loja_id = $1`, [lojaId])
}
