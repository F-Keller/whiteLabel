import { situacaoDaLoja } from './assinatura'
import { comLoja, comoSistema, type Tx } from './banco/conexao'
import { momentoNaLoja } from './horario'
import type { Area, DadosVitrine, LojaPublica, Pix, Politicas, Produto, Regra } from './tipos'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type R = Record<string, any>
export type LojaInterna = LojaPublica & { pix: Pix; politicas: Politicas; expiraHoras: number; suspensa: boolean }

export const lojaDe = (r: R): LojaInterna => ({
  id: r.id, slug: r.slug, nome: r.nome, descricao: r.descricao, segmento: r.segmento, logo: r.logo_id, capa: r.capa_id, banners: r.banners,
  tema: r.tema, textos: r.textos, whatsapp: r.whatsapp, telefone: r.telefone, email: r.email, empresa: r.empresa,
  temPix: !!(r.pix?.ativo && r.pix?.chave), pix: r.pix, politicas: r.politicas, pausada: r.pausada, aceitaForaHorario: r.aceita_fora_horario,
  horarios: r.horarios, fuso: r.fuso, entregaAtiva: r.entrega_ativa, retiradaAtiva: r.retirada_ativa, pagamentos: r.pagamentos, expiraHoras: r.expira_horas,
  suspensa: situacaoDaLoja({ suspensa: r.suspensa, demonstracao: r.demonstracao, testeAte: r.teste_ate, venceEm: r.vence_em, tolerancia: r.tolerancia_dias }, momentoNaLoja(r.fuso).data) === 'suspensa',
})
/** Remove o que não pode ir para o navegador do cliente. */
export function publica(l: LojaInterna): LojaPublica {
  const { pix: _p, politicas: _o, expiraHoras: _e, suspensa: _s, ...resto } = l
  return resto
}
export const areaDe = (r: R): Area => ({
  id: r.id, nome: r.nome, tipo: r.tipo, cidade: r.cidade, bairros: r.bairros, ufs: r.ufs, cepIni: r.cep_ini, cepFim: r.cep_fim,
  taxa: r.taxa, prazo: r.prazo, minimo: r.minimo, envio: r.envio, ativa: r.ativa,
})
export const regraDe = (r: R): Regra => ({
  id: r.id, tipo: r.tipo, nome: r.nome, codigo: r.codigo, ativa: r.ativa, inicio: r.inicio, fim: r.fim, dias: r.dias, horaIni: r.hora_ini, horaFim: r.hora_fim,
  minimo: r.minimo, produtos: r.produtos, categorias: r.categorias, areas: r.areas, descontoTipo: r.desconto_tipo, descontoValor: r.desconto_valor,
  soma: r.soma, limiteTotal: r.limite_total, limiteCliente: r.limite_cliente, pagamento: r.pagamento,
})
const produtoDe = (r: R, variacoes: R[], grupos: R[]): Produto => ({
  id: r.id, categoriaId: r.categoria_id, nome: r.nome, descricao: r.descricao, preco: r.preco, imagem: r.imagem_id, destaque: r.destaque, ativo: r.ativo,
  esgotado: r.esgotado, estoque: r.estoque, permiteObs: r.permite_obs, eixos: r.eixos,
  variacoes: variacoes.filter((v) => v.produto_id === r.id).map((v) => ({ id: v.id, opcoes: v.opcoes, preco: v.preco, estoque: v.estoque, esgotado: v.esgotado })),
  grupos: grupos.filter((g) => g.produto_id === r.id).map((g) => ({ id: g.id, nome: g.nome, minimo: g.minimo, maximo: g.maximo, itens: g.itens })),
})

export async function acharLoja(slug: string): Promise<{ id: string; slug: string } | null> {
  return comoSistema(async (t) => {
    const [l] = await t.q<{ id: string; slug: string }>(
      `select id, slug from app.lojas where slug = $1 union all select l.id, l.slug from app.slugs_antigos s join app.lojas l on l.id = s.loja_id where s.slug = $1 limit 1`, [slug])
    return l ?? null
  })
}

export type Completo = Omit<DadosVitrine, 'loja'> & { loja: LojaInterna }
/** Uma consulta só, já limitada à loja pela segurança do banco. */
export async function lerTudo(t: Tx): Promise<Completo> {
  const [r] = await t.q(`select
    (select to_jsonb(l) from app.lojas l) loja,
    (select coalesce(jsonb_agg(to_jsonb(c) order by c.ordem, c.nome), '[]') from app.categorias c) categorias,
    (select coalesce(jsonb_agg(to_jsonb(p) order by p.ordem, p.nome), '[]') from app.produtos p) produtos,
    (select coalesce(jsonb_agg(to_jsonb(v) order by v.ordem), '[]') from app.variacoes v) variacoes,
    (select coalesce(jsonb_agg(to_jsonb(g) order by g.ordem), '[]') from app.grupos g) grupos,
    (select coalesce(jsonb_agg(to_jsonb(a) order by a.ordem, a.nome), '[]') from app.areas a) areas,
    (select coalesce(jsonb_agg(to_jsonb(g) order by g.criado_em), '[]') from app.regras g) regras`)
  return {
    loja: lojaDe(r.loja), categorias: r.categorias.map((c: R) => ({ id: c.id, nome: c.nome })),
    produtos: r.produtos.map((p: R) => produtoDe(p, r.variacoes, r.grupos)), areas: r.areas.map(areaDe), regras: r.regras.map(regraDe),
  }
}

export async function carregarVitrine(lojaId: string): Promise<{ suspensa: boolean; dados: DadosVitrine; politicas: Politicas }> {
  const c = await comLoja(lojaId, lerTudo)
  const produtos = c.produtos.filter((p) => p.ativo).map((p) => {
    const variacoes = p.variacoes.map((v) => ({ ...v, esgotado: v.esgotado || v.estoque === 0 }))
    return { ...p, variacoes, esgotado: p.esgotado || (variacoes.length ? variacoes.every((v) => v.esgotado) : p.estoque === 0) }
  })
  return {
    suspensa: c.loja.suspensa,
    politicas: c.loja.politicas,
    dados: {
      loja: publica(c.loja), produtos,
      categorias: c.categorias.filter((k) => produtos.some((p) => p.categoriaId === k.id)),
      areas: c.areas.filter((a) => a.ativa),
      // Cupons ficam no servidor: o cliente precisa saber o código.
      regras: c.regras.filter((r) => r.ativa && r.tipo !== 'cupom'),
    },
  }
}
