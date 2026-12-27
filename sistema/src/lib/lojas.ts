import { randomUUID } from 'node:crypto'
import type { Tx } from './banco/conexao'
import { LANCHERIA, type LojaDemo, MODA, RESTAURANTE } from './demo/catalogos'
import { logo, paraWebp } from './demo/ilustracoes'
import { MODELOS } from './modelos'
import type { Segmento, Tema } from './tipos'
import { textoSobre } from './cores'

const EXEMPLOS: Record<Segmento, LojaDemo> = { lancheria: LANCHERIA, moda: MODA, restaurante: RESTAURANTE }

/** "Cantina da Rosa" vira CR. Nome de uma palavra usa a primeira letra. */
export const iniciais = (nome: string) => (nome.match(/[\p{L}\p{N}]+/gu) ?? []).filter((p, i) => !i || !/^(d[aeo]s?|e|a|o)$/i.test(p)).slice(0, 2).map((p) => p[0]).join('') || 'L'

export type NovaLoja = {
  slug: string; nome: string; descricao?: string; segmento: Segmento; demonstracao?: boolean; exemplos?: boolean; tema?: Partial<Tema>
  capa?: Buffer; logo?: Buffer; whatsapp?: string; campos?: Record<string, unknown>
}
/** Cria a loja a partir do modelo do segmento. Roda com acesso de sistema. */
export async function criarLoja(t: Tx, n: NovaLoja): Promise<string> {
  const m = MODELOS[n.segmento]
  const tema = { ...m.tema, ...n.tema }
  const [{ id }] = await t.q<{ id: string }>(`insert into app.lojas (slug, nome, descricao, segmento, demonstracao, tema, horarios, pagamentos, aceita_fora_horario, expira_horas, whatsapp)
    values ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9,$10,$11) returning id`,
    [n.slug, n.nome, n.descricao ?? '', n.segmento, !!n.demonstracao, JSON.stringify(tema), JSON.stringify(m.horarios), JSON.stringify(m.pagamentos), m.foraHorario, m.expiraHoras, n.whatsapp ?? ''])
  const salvarImagem = async (dados: Buffer) => (await t.q<{ id: string }>('insert into app.imagens (loja_id, dados) values ($1, $2) returning id', [id, dados]))[0].id
  await t.q('update app.lojas set logo_id = $2, capa_id = $3 where id = $1',
    [id, await salvarImagem(n.logo ?? (await paraWebp(logo(iniciais(n.nome), tema.primaria, textoSobre(tema.primaria))))), n.capa ? await salvarImagem(n.capa) : null])

  if (!n.exemplos) {
    for (const [o, nome] of m.categorias.entries()) await t.q('insert into app.categorias (loja_id, nome, ordem) values ($1,$2,$3)', [id, nome, o])
    return id
  }
  const d = EXEMPLOS[n.segmento]
  const produtos = new Map<string, string>()
  const artes = new Map(await Promise.all(d.categorias.flatMap((c) => c.itens).filter((p) => p.arte).map(async (p) => [p.nome, await paraWebp(p.arte!)] as const)))
  for (const [oc, c] of d.categorias.entries()) {
    const [cat] = await t.q('insert into app.categorias (loja_id, nome, ordem) values ($1,$2,$3) returning id', [id, c.nome, oc])
    for (const [op, p] of c.itens.entries()) {
      const img = p.arte ? await salvarImagem(artes.get(p.nome)!) : null
      const [prod] = await t.q(`insert into app.produtos (loja_id, categoria_id, nome, descricao, preco, imagem_id, destaque, eixos, ordem) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) returning id`,
        [id, cat.id, p.nome, p.descricao, p.preco, img, !!p.destaque, JSON.stringify(p.eixos ?? []), op])
      produtos.set(p.nome, prod.id)
      const combinacoes = (p.eixos ?? []).reduce<Record<string, string>[]>((a, e) => a.flatMap((x) => e.valores.map((v) => ({ ...x, [e.nome]: v }))), [{}])
      if (p.eixos?.length) for (const [ov, opcoes] of combinacoes.entries())
        await t.q('insert into app.variacoes (loja_id, produto_id, opcoes, preco, estoque, ordem) values ($1,$2,$3::jsonb,$4,$5,$6)',
          [id, prod.id, JSON.stringify(opcoes), opcoes.Tamanho === 'Grande' ? p.preco + 900 : opcoes['Porção'] === 'Para dois' ? p.preco + 5400 : null, n.segmento === 'moda' ? (p.estoque?.(opcoes) ?? null) : null, ov])
      for (const [og, g] of (p.grupos ?? []).entries())
        await t.q('insert into app.grupos (loja_id, produto_id, nome, minimo, maximo, itens, ordem) values ($1,$2,$3,$4,$5,$6::jsonb,$7)',
          [id, prod.id, g.nome, g.minimo, g.maximo, JSON.stringify(g.itens.map(([nome, preco]) => ({ id: randomUUID(), nome, preco }))), og])
    }
  }
  const areas = new Map<string, string>()
  for (const [oa, a] of d.areas.entries()) {
    const [r] = await t.q(`insert into app.areas (loja_id, nome, tipo, cidade, bairros, ufs, taxa, prazo, minimo, envio, ordem) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
      [id, a.nome, a.tipo, a.cidade ?? '', a.bairros ?? [], a.ufs ?? [], a.taxa, a.prazo ?? '', a.minimo ?? 0, !!a.envio, oa])
    areas.set(a.nome!, r.id)
  }
  for (const r of d.regras)
    await t.q(`insert into app.regras (loja_id, tipo, nome, codigo, dias, minimo, produtos, areas, desconto_tipo, desconto_valor, soma, limite_cliente, pagamento) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)`,
      [id, r.tipo, r.nome, r.codigo ?? null, r.dias ?? [], r.minimo ?? 0, r.doProduto ? [produtos.get(r.doProduto)] : [], r.daArea ? [areas.get(r.daArea)] : [],
        r.descontoTipo ?? null, r.descontoValor ?? 0, r.soma ?? true, r.limiteCliente ?? null, r.pagamento ? JSON.stringify(r.pagamento) : null])
  return id
}
