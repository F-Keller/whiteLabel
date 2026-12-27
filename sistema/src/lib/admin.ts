import { z } from 'zod'
import { Aviso } from './acao'
import { type SituacaoLoja, situacaoDaLoja } from './assinatura'
import { comoSistema, type Tx } from './banco/conexao'
import { corValida } from './cores'
import { reais } from './dinheiro'
import { momentoNaLoja, somarDias } from './horario'
import { tratarFoto } from './imagem'
import { criarLoja } from './lojas'
import { ler } from './painel'
import { criarLinkSenha } from './seguranca'
import { slugValido } from './texto'
import type { Papel, Segmento } from './tipos'

export type LojaAdmin = {
  id: string; slug: string; nome: string; segmento: Segmento; demonstracao: boolean; suspensa: boolean; planoId: string | null; plano: string | null; testeAte: string | null; venceEm: string | null
  situacao: SituacaoLoja; pedidos30: number; criadoEm: string
}
const SQL = `select l.id, l.slug, l.nome, l.segmento, l.demonstracao, l.suspensa, l.plano_id "planoId", p.nome plano, l.teste_ate::text "testeAte", l.vence_em::text "venceEm", l.tolerancia_dias tolerancia, l.fuso, l.criado_em::text "criadoEm",
  (select count(*)::int from app.pedidos where loja_id = l.id and criado_em > now() - interval '30 days' and status not in ('recusado','cancelado','expirado')) "pedidos30"
  from app.lojas l left join app.planos p on p.id = l.plano_id`
const comSituacao = (l: LojaAdmin & { tolerancia: number; fuso: string }): LojaAdmin => ({ ...l, situacao: situacaoDaLoja(l, momentoNaLoja(l.fuso).data) })
export const listarLojas = () => comoSistema(async (t) => (await t.q<LojaAdmin & { tolerancia: number; fuso: string }>(`${SQL} order by l.demonstracao, l.nome`)).map(comSituacao))

export type Plano = { id: string; nome: string; preco: number; descricao: string; ativo: boolean }
export const listarPlanos = () => comoSistema((t) => t.q<Plano>('select id, nome, preco, descricao, ativo from app.planos order by preco'))
export const resumoAdmin = () => comoSistema(async (t) => (await t.q<{ recebido: number; erros: number }>(`select (select coalesce(sum(valor), 0)::float8 from app.mensalidades where criado_em >= date_trunc('month', now())) recebido, (select count(*)::int from app.erros where em > now() - interval '7 days') erros`))[0])
export const listarErros = () => comoSistema((t) => t.q<{ caminho: string; mensagem: string; n: number; ultimo: string }>('select caminho, mensagem, count(*)::int n, max(em)::text ultimo from app.erros group by 1, 2 order by max(em) desc limit 50'))

export async function detalheLoja(id: string) {
  if (!z.uuid().safeParse(id).success) return null
  return comoSistema(async (t) => {
    const [l] = await t.q<LojaAdmin & { tolerancia: number; fuso: string }>(`${SQL} where l.id = $1`, [id])
    if (!l) return null
    return {
      loja: comSituacao(l),
      membros: await t.q<{ id: string; nome: string; email: string; papel: Papel; temSenha: boolean }>('select u.id, u.nome, u.email, m.papel, u.senha_hash is not null "temSenha" from app.membros m join app.usuarios u on u.id = m.usuario_id where m.loja_id = $1 order by m.papel desc, u.nome', [id]),
      pagamentos: await t.q<{ id: string; valor: number; valeAte: string; por: string; em: string }>('select id, valor, vale_ate::text "valeAte", registrado_por por, criado_em::text em from app.mensalidades where loja_id = $1 order by criado_em desc limit 24', [id]),
      antigos: (await t.q<{ slug: string }>('select slug from app.slugs_antigos where loja_id = $1', [id])).map((s) => s.slug),
    }
  })
}

const hist = (t: Tx, loja: string, autor: string, acao: string, detalhe = '') => t.q('insert into app.historico (loja_id, autor, acao, detalhe) values ($1,$2,$3,$4)', [loja, `${autor} (sistema)`, acao, detalhe])
const id = z.uuid()
const data = z.iso.date('Informe uma data válida.')
const slug = z.string().trim().toLowerCase().refine(slugValido, 'Este link não pode ser usado. Use letras minúsculas, números e hífen.')

async function conferirSlug(t: Tx, s: string, loja: string | null) {
  const [ocupado] = await t.q('select 1 from app.lojas where slug = $1 and id is distinct from $2 union all select 1 from app.slugs_antigos where slug = $1 and loja_id is distinct from $2', [s, loja])
  if (ocupado) throw new Aviso('Este link já é usado por outra loja.')
}
/** Quem administra o sistema pode ligar uma pessoa que já existe a outra loja; o lojista, não. */
async function ligarPessoa(t: Tx, loja: string, p: { nome: string; email: string; papel: Papel }): Promise<string | null> {
  const [existe] = await t.q<{ id: string; tem: boolean }>('select id, senha_hash is not null tem from app.usuarios where email = $1', [p.email])
  const pessoa = existe?.id ?? (await t.q<{ id: string }>('insert into app.usuarios (email, nome) values ($1,$2) returning id', [p.email, p.nome]))[0].id
  await t.q('insert into app.membros (loja_id, usuario_id, papel) values ($1,$2,$3) on conflict (loja_id, usuario_id) do update set papel = excluded.papel', [loja, pessoa, p.papel])
  return existe?.tem ? null : criarLinkSenha(t, 'usuario', pessoa)
}
const pessoa = z.object({ nome: z.string().trim().min(2, 'Informe o nome do dono.').max(60), email: z.email('Informe um e-mail válido.').trim().toLowerCase(), papel: z.enum(['dono', 'atendente']) })

const esquemaNova = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da loja.').max(60), slug, segmento: z.enum(['lancheria', 'restaurante', 'moda']), demonstracao: z.boolean(), exemplos: z.boolean(),
  primaria: z.string().refine(corValida).nullable(), logo: z.string().max(1_400_000, 'O logo é grande demais.').nullable(), diasTeste: z.int().min(0).max(365), planoId: id.nullable(), dono: pessoa.nullable(),
})
export type EntradaNovaLoja = z.input<typeof esquemaNova>
export async function novaLoja(autor: string, bruto: unknown): Promise<{ id: string; token: string | null }> {
  const d = ler(esquemaNova, bruto)
  const logo = d.logo ? await tratarFoto(Buffer.from(d.logo, 'base64')) : undefined
  return comoSistema(async (t) => {
    await conferirSlug(t, d.slug, null)
    const loja = await criarLoja(t, { slug: d.slug, nome: d.nome, segmento: d.segmento, demonstracao: d.demonstracao, exemplos: d.exemplos, logo, tema: d.primaria ? { primaria: d.primaria } : undefined })
    const hoje = momentoNaLoja('America/Sao_Paulo').data
    await t.q('update app.lojas set teste_ate = $2, plano_id = $3 where id = $1', [loja, d.demonstracao ? null : somarDias(hoje, d.diasTeste), d.planoId])
    if (d.demonstracao) await t.q('update app.lojas set aceita_fora_horario = true where id = $1', [loja])
    await hist(t, loja, autor, 'Criou a loja', d.nome)
    return { id: loja, token: d.dono ? await ligarPessoa(t, loja, d.dono) : null }
  })
}
export const adicionarPessoa = (autor: string, loja: string, bruto: unknown) => comoSistema(async (t) => {
  const p = ler(pessoa, bruto)
  const token = await ligarPessoa(t, ler(id, loja), p)
  await hist(t, loja, autor, 'Adicionou à equipe', `${p.nome} (${p.papel})`)
  return token
})
export const senhaDaPessoa = (autor: string, loja: string, usuario: string) => comoSistema(async (t) => {
  const [u] = await t.q('select u.admin from app.usuarios u join app.membros m on m.usuario_id = u.id where u.id = $1 and m.loja_id = $2', [ler(id, usuario), ler(id, loja)])
  if (!u) throw new Aviso('Esta pessoa não faz parte da loja.')
  if (u.admin) throw new Aviso('A senha da administração não é trocada por aqui.')
  await hist(t, loja, autor, 'Gerou link de nova senha', 'Equipe')
  return criarLinkSenha(t, 'usuario', usuario)
})
export const mudarLink = (autor: string, loja: string, novo: unknown) => comoSistema(async (t) => {
  const s = ler(slug, novo)
  const [l] = await t.q('select slug from app.lojas where id = $1 for update', [ler(id, loja)])
  if (!l) throw new Aviso('Loja não encontrada.')
  if (l.slug === s) return
  await conferirSlug(t, s, loja)
  await t.q('delete from app.slugs_antigos where slug = $1', [s])
  await t.q('insert into app.slugs_antigos (slug, loja_id) values ($1,$2)', [l.slug, loja])
  await t.q('update app.lojas set slug = $2 where id = $1', [loja, s])
  await hist(t, loja, autor, 'Mudou o link da loja', `de ${l.slug} para ${s}`)
})
export const salvarCobranca = (autor: string, loja: string, bruto: unknown) => comoSistema(async (t) => {
  const d = ler(z.object({ planoId: id.nullable(), testeAte: data.nullable(), venceEm: data.nullable(), demonstracao: z.boolean() }), bruto)
  await t.q('update app.lojas set plano_id=$2, teste_ate=$3, vence_em=$4, demonstracao=$5 where id=$1', [ler(id, loja), d.planoId, d.testeAte, d.venceEm, d.demonstracao])
  await hist(t, loja, autor, 'Mudou o plano ou o vencimento')
})
export const registrarPagamento = (autor: string, loja: string, bruto: unknown) => comoSistema(async (t) => {
  const d = ler(z.object({ valor: z.int('Informe o valor.').min(0), valeAte: data }), bruto)
  await t.q('insert into app.mensalidades (loja_id, valor, vale_ate, registrado_por) values ($1,$2,$3,$4)', [ler(id, loja), d.valor, d.valeAte, autor])
  // Pagar reativa: a suspensão manual também sai.
  await t.q('update app.lojas set vence_em = $2, suspensa = false where id = $1', [loja, d.valeAte])
  await hist(t, loja, autor, 'Registrou a mensalidade', `${reais(d.valor)}, vale até ${d.valeAte.split('-').reverse().join('/')}`)
})
export const suspender = (autor: string, loja: string, valor: boolean) => comoSistema(async (t) => {
  await t.q('update app.lojas set suspensa = $2 where id = $1', [ler(id, loja), valor === true])
  await hist(t, loja, autor, valor ? 'Suspendeu a loja' : 'Reativou a loja')
})
/** Só lojas de demonstração podem ser apagadas. As de clientes são suspensas, e nada se perde. */
export const excluirDemo = (loja: string) => comoSistema(async (t) => {
  const [l] = await t.q('select demonstracao from app.lojas where id = $1', [ler(id, loja)])
  if (!l?.demonstracao) throw new Aviso('Só lojas de demonstração podem ser excluídas. Suspenda a loja em vez disso.')
  await t.q('delete from app.produtos where loja_id = $1', [loja])
  await t.q('delete from app.lojas where id = $1', [loja])
})
export const salvarPlano = (bruto: unknown) => comoSistema(async (t) => {
  const d = ler(z.object({ id: id.nullable(), nome: z.string().trim().min(1, 'Informe o nome do plano.').max(40), preco: z.int('Informe o preço.').min(0), descricao: z.string().trim().max(200), ativo: z.boolean() }), bruto)
  if (d.id) await t.q('update app.planos set nome=$2, preco=$3, descricao=$4, ativo=$5 where id=$1', [d.id, d.nome, d.preco, d.descricao, d.ativo])
  else await t.q('insert into app.planos (nome, preco, descricao, ativo) values ($1,$2,$3,$4)', [d.nome, d.preco, d.descricao, d.ativo])
})
