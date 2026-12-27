import { z } from 'zod'
import { Aviso } from './acao'
import { comoSistema, type Tx } from './banco/conexao'
import { corValida } from './cores'
import { reais } from './dinheiro'
import { cnpjValido, normalizarChave } from './pix'
import { criarLinkSenha } from './seguranca'
import { lerProdutos } from './planilha'
import { digitos, semAcento, telefoneBr } from './texto'
import type { Papel, Pix } from './tipos'
import { lerTudo } from './vitrine'

/** Tudo aqui roda dentro de uma loja só. Quem chama já conferiu a permissão. */
export type Ctx = { t: Tx; lojaId: string; autor: string }

export const registrar = (c: Ctx, acao: string, detalhe = '') =>
  c.t.q('insert into app.historico (loja_id, autor, acao, detalhe) values ($1,$2,$3,$4)', [c.lojaId, c.autor, acao, detalhe.slice(0, 500)])

export function ler<S extends z.ZodType>(esquema: S, v: unknown): z.output<S> {
  const r = esquema.safeParse(v)
  if (r.success) return r.data
  const i = r.error.issues[0]
  // As mensagens nossas são em português; as automáticas da biblioteca, não.
  throw new Aviso(/^(Invalid|Too|Unrecognized|Expected)/.test(i.message) ? `Confira o campo "${i.path.filter((p) => typeof p === 'string').at(-1) ?? 'informado'}".` : i.message)
}
const texto = (max: number) => z.string().trim().max(max, `Use no máximo ${max} caracteres.`)
const dinheiro = (falta = 'Informe o valor.') => z.int(falta).min(0, falta).max(100_000_000, 'Valor alto demais.')
const estoque = z.int('Estoque deve ser um número inteiro.').min(0, 'Estoque não pode ser negativo.').max(999_999).nullable()
const id = z.uuid()
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe o horário completo.')
const data = z.iso.date('Informe uma data válida.')

async function conferirImagens(c: Ctx, ids: (string | null)[]) {
  const usadas = [...new Set(ids.filter((x): x is string => !!x))]
  if (!usadas.length) return
  const achadas = await c.t.q('select id from app.imagens where id = any($1::uuid[])', [usadas])
  if (achadas.length !== usadas.length) throw new Aviso('A foto não foi encontrada. Envie de novo.')
}
/** Apaga fotos trocadas. Espera um dia para não apagar o que alguém acabou de enviar e ainda não salvou. */
const limparImagens = (c: Ctx) => c.t.q(`delete from app.imagens i where criado_em < now() - interval '1 day'
  and not exists (select 1 from app.produtos p where p.imagem_id = i.id)
  and not exists (select 1 from app.lojas l where i.id in (l.logo_id, l.capa_id) or l.banners ? i.id::text)`)

// Catálogo --------------------------------------------------------------------------
export async function salvarCategoria(c: Ctx, bruto: unknown): Promise<string> {
  const d = ler(z.object({ id: id.nullable(), nome: texto(40).min(1, 'Informe o nome da categoria.') }), bruto)
  if (d.id) {
    await c.t.q('update app.categorias set nome = $2 where id = $1', [d.id, d.nome])
    return d.id
  }
  const [r] = await c.t.q<{ id: string }>('insert into app.categorias (loja_id, nome, ordem) values ($1, $2, (select coalesce(max(ordem), -1) + 1 from app.categorias)) returning id', [c.lojaId, d.nome])
  return r.id
}
export async function excluirCategoria(c: Ctx, alvo: string) {
  const [{ n }] = await c.t.q<{ n: number }>('select count(*)::int n from app.produtos where categoria_id = $1', [ler(id, alvo)])
  if (n) throw new Aviso(`Esta categoria tem ${n} ${n === 1 ? 'produto' : 'produtos'}. Mova ou exclua antes.`)
  await c.t.q('delete from app.categorias where id = $1', [alvo])
}
export async function ordenar(c: Ctx, tabela: 'categorias' | 'produtos', ids: unknown) {
  if (tabela !== 'categorias' && tabela !== 'produtos') throw new Aviso('Lista desconhecida.')
  const lista = ler(z.array(id).max(1000), ids)
  await c.t.q(`update app.${tabela} x set ordem = o.n from unnest($1::uuid[]) with ordinality o(id, n) where x.id = o.id`, [lista])
}

const esquemaProduto = z.object({
  id: id.nullable(), categoriaId: z.uuid('Escolha uma categoria.'), nome: texto(80).min(1, 'Informe o nome do produto.'), descricao: texto(600),
  preco: dinheiro('Informe o preço.'), imagem: id.nullable(), destaque: z.boolean(), ativo: z.boolean(), esgotado: z.boolean(), permiteObs: z.boolean(),
  estoque, estoqueVisto: estoque,
  eixos: z.array(z.object({ nome: texto(30).min(1, 'Dê um nome para a variação, como Tamanho.'), valores: z.array(texto(40).min(1)).min(1, 'Informe as opções da variação.').max(30) })).max(3),
  variacoes: z.array(z.object({ id: id.nullable(), opcoes: z.record(z.string(), z.string()), preco: dinheiro().nullable(), estoque, estoqueVisto: estoque, esgotado: z.boolean() })).max(200, 'São combinações demais. Divida em dois produtos.'),
  grupos: z.array(z.object({
    id: id.nullable(), nome: texto(60).min(1, 'Dê um nome para o grupo de adicionais.'), minimo: z.int().min(0).max(50), maximo: z.int().min(1, 'O máximo precisa ser pelo menos 1.').max(50),
    itens: z.array(z.object({ id: z.string().min(1).max(64), nome: texto(60).min(1, 'Informe o nome de cada adicional.'), preco: dinheiro('Informe o preço do adicional, ou 0.'), esgotado: z.boolean().optional() })).min(1, 'Coloque pelo menos um adicional no grupo.').max(50),
  }).refine((g) => g.minimo <= g.maximo, 'No grupo de adicionais, o mínimo não pode passar do máximo.')).max(15),
})
export type EntradaProduto = z.input<typeof esquemaProduto>
const chaveDe = (o: Record<string, string>) => JSON.stringify(Object.entries(o).sort())
export const combinar = (eixos: { nome: string; valores: string[] }[]) =>
  eixos.length ? eixos.reduce<Record<string, string>[]>((a, e) => a.flatMap((x) => e.valores.map((v) => ({ ...x, [e.nome]: v }))), [{}]) : []

export async function salvarProduto(c: Ctx, bruto: unknown): Promise<string> {
  const d = ler(esquemaProduto, bruto)
  if (new Set(d.eixos.map((e) => e.nome.toLowerCase())).size !== d.eixos.length || d.eixos.some((e) => new Set(e.valores.map((v) => v.toLowerCase())).size !== e.valores.length))
    throw new Aviso('Há variações repetidas.')
  const esperadas = combinar(d.eixos).map(chaveDe)
  const recebidas = d.variacoes.map((v) => chaveDe(v.opcoes))
  if (esperadas.length !== recebidas.length || esperadas.some((k) => !recebidas.includes(k))) throw new Aviso('As combinações não batem com as opções. Recarregue a página.')
  await conferirImagens(c, [d.imagem])
  const [cat] = await c.t.q('select 1 from app.categorias where id = $1', [d.categoriaId])
  if (!cat) throw new Aviso('Escolha uma categoria.')

  let produto = d.id
  const antes = new Map<string, { preco: number | null; estoque: number | null }>()
  if (produto) {
    const [a] = await c.t.q<{ nome: string; preco: number; estoque: number | null }>('select nome, preco, estoque from app.produtos where id = $1 for update', [produto])
    if (!a) throw new Aviso('Este produto não existe mais.')
    for (const v of await c.t.q<{ id: string; preco: number | null; estoque: number | null }>('select id, preco, estoque from app.variacoes where produto_id = $1 for update', [produto])) antes.set(v.id, v)
    // Se a pessoa não mexeu no estoque, mantém o do banco: pode ter havido venda enquanto ela editava.
    const novoEstoque = d.estoque === d.estoqueVisto ? a.estoque : d.estoque
    await c.t.q(`update app.produtos set categoria_id=$2, nome=$3, descricao=$4, preco=$5, imagem_id=$6, destaque=$7, ativo=$8, esgotado=$9, permite_obs=$10, estoque=$11, eixos=$12::jsonb where id=$1`,
      [produto, d.categoriaId, d.nome, d.descricao, d.preco, d.imagem, d.destaque, d.ativo, d.esgotado, d.permiteObs, d.variacoes.length ? null : novoEstoque, JSON.stringify(d.eixos)])
    if (a.preco !== d.preco) await registrar(c, 'Mudou o preço', `${d.nome}: de ${reais(a.preco)} para ${reais(d.preco)}`)
    else await registrar(c, 'Editou o produto', d.nome)
  } else {
    const [r] = await c.t.q<{ id: string }>(`insert into app.produtos (loja_id, categoria_id, nome, descricao, preco, imagem_id, destaque, ativo, esgotado, permite_obs, estoque, eixos, ordem)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,(select coalesce(max(ordem), -1) + 1 from app.produtos where categoria_id = $2)) returning id`,
      [c.lojaId, d.categoriaId, d.nome, d.descricao, d.preco, d.imagem, d.destaque, d.ativo, d.esgotado, d.permiteObs, d.variacoes.length ? null : d.estoque, JSON.stringify(d.eixos)])
    produto = r.id
    await registrar(c, 'Criou o produto', `${d.nome}, ${reais(d.preco)}`)
  }

  const ficam: string[] = []
  for (const [n, v] of d.variacoes.entries()) {
    const a = v.id ? antes.get(v.id) : undefined
    if (a) {
      await c.t.q('update app.variacoes set opcoes=$2::jsonb, preco=$3, estoque=$4, esgotado=$5, ordem=$6 where id=$1',
        [v.id, JSON.stringify(v.opcoes), v.preco, v.estoque === v.estoqueVisto ? a.estoque : v.estoque, v.esgotado, n])
      if (a.preco !== v.preco) await registrar(c, 'Mudou o preço', `${d.nome} (${Object.values(v.opcoes).join(', ')}): de ${reais(a.preco ?? d.preco)} para ${reais(v.preco ?? d.preco)}`)
      ficam.push(v.id!)
    } else {
      const [r] = await c.t.q<{ id: string }>('insert into app.variacoes (loja_id, produto_id, opcoes, preco, estoque, esgotado, ordem) values ($1,$2,$3::jsonb,$4,$5,$6,$7) returning id',
        [c.lojaId, produto, JSON.stringify(v.opcoes), v.preco, v.estoque, v.esgotado, n])
      ficam.push(r.id)
    }
  }
  await c.t.q('delete from app.variacoes where produto_id = $1 and id <> all($2::uuid[])', [produto, ficam])
  // Os adicionais ficam copiados em cada pedido, então recriar os grupos não altera vendas passadas.
  await c.t.q('delete from app.grupos where produto_id = $1', [produto])
  for (const [n, g] of d.grupos.entries())
    await c.t.q('insert into app.grupos (loja_id, produto_id, nome, minimo, maximo, itens, ordem) values ($1,$2,$3,$4,$5,$6::jsonb,$7)', [c.lojaId, produto, g.nome, g.minimo, g.maximo, JSON.stringify(g.itens), n])
  await limparImagens(c)
  return produto
}
export async function excluirProduto(c: Ctx, alvo: string) {
  const [r] = await c.t.q('delete from app.produtos where id = $1 returning nome', [ler(id, alvo)])
  if (r) await registrar(c, 'Excluiu o produto', r.nome)
}
export async function marcarEsgotado(c: Ctx, produto: string, valor: boolean) {
  const [r] = await c.t.q('update app.produtos set esgotado = $2 where id = $1 returning nome', [ler(id, produto), valor === true])
  if (r) await registrar(c, valor ? 'Marcou como esgotado' : 'Voltou a vender', r.nome)
}

// Entrega e funcionamento --------------------------------------------------------------
const UF = z.string().trim().toUpperCase().length(2)
const esquemaArea = z.object({
  id: id.nullable(), nome: texto(60).min(1, 'Dê um nome para a área.'), tipo: z.enum(['bairro', 'cep', 'cidade', 'uf']), cidade: texto(80), bairros: z.array(texto(80).min(1)).max(200), ufs: z.array(UF).max(27),
  cepIni: z.string().transform(digitos), cepFim: z.string().transform(digitos), taxa: dinheiro('Informe a taxa, ou marque "a combinar".').nullable(), prazo: texto(40), minimo: dinheiro(), envio: z.boolean(), ativa: z.boolean(),
}).superRefine((a, x) => {
  const erro = (message: string) => x.addIssue({ code: 'custom', message })
  if ((a.tipo === 'bairro' || a.tipo === 'cidade') && !a.cidade) erro('Informe a cidade.')
  if (a.tipo === 'bairro' && !a.bairros.length) erro('Informe pelo menos um bairro.')
  if (a.tipo === 'uf' && !a.ufs.length) erro('Escolha pelo menos um estado.')
  if (a.tipo === 'cep' && (a.cepIni.length !== 8 || a.cepFim.length !== 8 || a.cepIni > a.cepFim)) erro('Informe a faixa de CEP completa, do menor para o maior.')
})
export async function salvarArea(c: Ctx, bruto: unknown) {
  const a = ler(esquemaArea, bruto)
  const v = [a.nome, a.tipo, a.cidade, a.bairros, a.ufs, a.cepIni, a.cepFim, a.taxa, a.prazo, a.minimo, a.envio, a.ativa]
  if (a.id) await c.t.q('update app.areas set nome=$2,tipo=$3,cidade=$4,bairros=$5,ufs=$6,cep_ini=$7,cep_fim=$8,taxa=$9,prazo=$10,minimo=$11,envio=$12,ativa=$13 where id=$1', [a.id, ...v])
  else await c.t.q('insert into app.areas (loja_id,nome,tipo,cidade,bairros,ufs,cep_ini,cep_fim,taxa,prazo,minimo,envio,ativa,ordem) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,(select coalesce(max(ordem),-1)+1 from app.areas))', [c.lojaId, ...v])
  await registrar(c, a.id ? 'Editou a área de entrega' : 'Criou a área de entrega', `${a.nome}: ${a.taxa == null ? 'a combinar' : reais(a.taxa)}`)
}
export async function excluirArea(c: Ctx, alvo: string) {
  const [r] = await c.t.q('delete from app.areas where id = $1 returning nome', [ler(id, alvo)])
  if (r) await registrar(c, 'Excluiu a área de entrega', r.nome)
}

const esquemaFuncionamento = z.object({
  horarios: z.array(z.object({ dia: z.int().min(0).max(6), abre: hora, fecha: hora })).max(28), aceitaForaHorario: z.boolean(), expiraHoras: z.int('Informe o prazo em horas.').min(1, 'O prazo mínimo é 1 hora.').max(720, 'O prazo máximo é 720 horas.'),
  entregaAtiva: z.boolean(), retiradaAtiva: z.boolean(),
}).refine((f) => f.entregaAtiva || f.retiradaAtiva, 'Deixe ligada a entrega, a retirada ou as duas.')
export async function salvarFuncionamento(c: Ctx, bruto: unknown) {
  const f = ler(esquemaFuncionamento, bruto)
  await c.t.q('update app.lojas set horarios=$2::jsonb, aceita_fora_horario=$3, expira_horas=$4, entrega_ativa=$5, retirada_ativa=$6 where id=$1',
    [c.lojaId, JSON.stringify(f.horarios), f.aceitaForaHorario, f.expiraHoras, f.entregaAtiva, f.retiradaAtiva])
  await registrar(c, 'Mudou o funcionamento')
}
export async function pausar(c: Ctx, valor: boolean) {
  await c.t.q('update app.lojas set pausada = $2 where id = $1', [c.lojaId, valor === true])
  await registrar(c, valor ? 'Pausou os pedidos' : 'Voltou a receber pedidos')
}

const metodos = z.object({ dinheiro: z.boolean(), debito: z.boolean(), credito: z.boolean(), pix: z.boolean() })
const esquemaPagamento = z.object({
  pagamentos: z.object({ entrega: metodos, retirada: metodos }),
  pix: z.object({ ativo: z.boolean(), chave: texto(80), nome: texto(60), cidade: texto(40) }),
})
export async function salvarPagamento(c: Ctx, bruto: unknown) {
  const d = ler(esquemaPagamento, bruto)
  const chave = d.pix.chave ? normalizarChave(d.pix.chave) : ''
  if (chave === null) throw new Aviso('Esta chave Pix não parece válida. Telefone precisa começar com +55.')
  if (d.pix.ativo && (!chave || !d.pix.nome || !d.pix.cidade)) throw new Aviso('Para receber por Pix, informe a chave, o nome de quem recebe e a cidade.')
  const [antes] = await c.t.q<{ pix: Pix }>('select pix from app.lojas')
  await c.t.q('update app.lojas set pagamentos=$2::jsonb, pix=$3::jsonb where id=$1', [c.lojaId, JSON.stringify(d.pagamentos), JSON.stringify({ ...d.pix, chave })])
  if (antes.pix.chave !== chave) await registrar(c, 'Mudou a chave Pix', `de ${mascara(antes.pix.chave)} para ${mascara(chave)}`)
  else await registrar(c, 'Mudou as formas de pagamento')
}
/** O histórico mostra o bastante para reconhecer a chave, sem repeti-la inteira. */
const mascara = (k: string) => (k ? `${k.slice(0, 4)}…${k.slice(-4)}` : 'nenhuma')

const esquemaEmpresa = z.object({
  whatsapp: texto(30), telefone: texto(30), email: z.union([z.literal(''), z.email('Informe um e-mail válido.')]),
  empresa: z.object({ razao: texto(100), cnpj: texto(20), endereco: texto(160), cidade: texto(60), uf: z.union([z.literal(''), UF]) }),
  politicas: z.object({ trocas: texto(6000), privacidade: texto(6000) }),
})
export async function salvarEmpresa(c: Ctx, bruto: unknown) {
  const d = ler(esquemaEmpresa, bruto)
  const fone = (v: string, nome: string) => { if (!v) return ''; const t = telefoneBr(v); if (!t) throw new Aviso(`Confira o ${nome}: informe o DDD e o número.`); return t }
  const whatsapp = fone(d.whatsapp, 'WhatsApp')
  const cnpj = digitos(d.empresa.cnpj)
  if (cnpj && !cnpjValido(cnpj)) throw new Aviso('Este CNPJ não é válido.')
  const [antes] = await c.t.q('select whatsapp from app.lojas')
  await c.t.q('update app.lojas set whatsapp=$2, telefone=$3, email=$4, empresa=$5::jsonb, politicas=$6::jsonb where id=$1',
    [c.lojaId, whatsapp, fone(d.telefone, 'telefone'), d.email, JSON.stringify({ ...d.empresa, cnpj }), JSON.stringify(d.politicas)])
  await registrar(c, antes.whatsapp !== whatsapp ? 'Mudou o WhatsApp da loja' : 'Mudou os dados da empresa', antes.whatsapp !== whatsapp ? `de ${antes.whatsapp || 'nenhum'} para ${whatsapp || 'nenhum'}` : '')
}

const cor = z.string().refine(corValida, 'Escolha uma cor válida.')
const esquemaAparencia = z.object({
  nome: texto(60).min(2, 'Informe o nome da loja.'), descricao: texto(160), logo: id.nullable(), capa: id.nullable(), banners: z.array(id).max(5),
  tema: z.object({ primaria: cor, fundo: cor, fonte: z.enum(['lanche', 'bistro', 'moda', 'limpa', 'feira']), cartao: z.enum(['lista', 'grade', 'cardapio']), cantos: z.int().min(0).max(28) }),
  textos: z.object({ aviso: texto(120) }),
})
export type EntradaAparencia = z.input<typeof esquemaAparencia>
export async function salvarAparencia(c: Ctx, bruto: unknown) {
  const d = ler(esquemaAparencia, bruto)
  await conferirImagens(c, [d.logo, d.capa, ...d.banners])
  await c.t.q('update app.lojas set nome=$2, descricao=$3, logo_id=$4, capa_id=$5, banners=$6::jsonb, tema=$7::jsonb, textos=$8::jsonb where id=$1',
    [c.lojaId, d.nome, d.descricao, d.logo, d.capa, JSON.stringify(d.banners), JSON.stringify(d.tema), JSON.stringify(d.textos)])
  await limparImagens(c)
  await registrar(c, 'Mudou a aparência')
}

// Promoções, cupons e condições ------------------------------------------------------------
const esquemaRegra = z.object({
  id: id.nullable(), tipo: z.enum(['preco_item', 'desconto_valor', 'cupom', 'entrega_gratis', 'condicao_pagamento']), nome: texto(60).min(1, 'Dê um nome para a regra.'),
  codigo: z.string().trim().toUpperCase().nullable(), ativa: z.boolean(), inicio: data.nullable(), fim: data.nullable(), dias: z.array(z.int().min(0).max(6)).max(7), horaIni: hora.nullable(), horaFim: hora.nullable(),
  minimo: dinheiro(), produtos: z.array(id).max(500), categorias: z.array(id).max(100), areas: z.array(id).max(100),
  descontoTipo: z.enum(['percentual', 'valor', 'preco', 'entrega']).nullable(), descontoValor: dinheiro('Informe o desconto.'), soma: z.boolean(),
  limiteTotal: z.int().min(1, 'O limite precisa ser pelo menos 1.').nullable(), limiteCliente: z.int().min(1, 'O limite precisa ser pelo menos 1.').nullable(),
  pagamento: z.object({ metodo: z.enum(['dinheiro', 'debito', 'credito', 'pix']), parcelas: z.int().min(1).max(24, 'O máximo é 24 parcelas.'), somenteAcima: z.boolean() }).nullable(),
}).superRefine((r, x) => {
  const erro = (message: string) => x.addIssue({ code: 'custom', message })
  const permitido = { preco_item: ['percentual', 'valor', 'preco'], desconto_valor: ['percentual', 'valor'], cupom: ['percentual', 'valor', 'entrega'], entrega_gratis: [null], condicao_pagamento: [null] }[r.tipo] as (string | null)[]
  if (!permitido.includes(r.descontoTipo)) erro('Escolha o tipo de desconto.')
  if (r.descontoTipo && r.descontoTipo !== 'entrega' && r.descontoValor <= 0) erro('Informe o desconto.')
  if (r.descontoTipo === 'percentual' && r.descontoValor > 100) erro('O desconto não pode passar de 100%.')
  if (r.tipo === 'cupom' && !/^[A-Z0-9]{3,20}$/.test(r.codigo ?? '')) erro('O código do cupom usa de 3 a 20 letras e números, sem espaço nem acento.')
  if (r.tipo === 'preco_item' && r.descontoTipo !== 'percentual' && !r.produtos.length && !r.categorias.length) erro('Escolha os produtos ou categorias da promoção.')
  if (r.tipo === 'condicao_pagamento' && !r.pagamento) erro('Escolha a forma de pagamento.')
  if (r.tipo === 'condicao_pagamento' && !r.minimo) erro('Informe a partir de qual valor a condição vale.')
  if (!r.horaIni !== !r.horaFim) erro('Informe o começo e o fim do horário.')
  if (r.inicio && r.fim && r.fim < r.inicio) erro('A data final é anterior à inicial.')
})
export type EntradaRegra = z.input<typeof esquemaRegra>
export async function salvarRegra(c: Ctx, bruto: unknown) {
  const r = ler(esquemaRegra, bruto)
  const codigo = r.tipo === 'cupom' ? r.codigo : null
  if (codigo && (await c.t.q('select 1 from app.regras where codigo = $1 and id is distinct from $2', [codigo, r.id])).length) throw new Aviso('Já existe um cupom com este código.')
  const v = [r.nome, codigo, r.ativa, r.inicio, r.fim, r.dias.length === 7 ? [] : r.dias, r.horaIni, r.horaFim, r.minimo, r.produtos, r.categorias, r.areas, r.descontoTipo, r.descontoValor, r.soma, r.limiteTotal, r.limiteCliente, r.pagamento ? JSON.stringify(r.pagamento) : null]
  if (r.id) await c.t.q('update app.regras set nome=$2,codigo=$3,ativa=$4,inicio=$5,fim=$6,dias=$7,hora_ini=$8,hora_fim=$9,minimo=$10,produtos=$11,categorias=$12,areas=$13,desconto_tipo=$14,desconto_valor=$15,soma=$16,limite_total=$17,limite_cliente=$18,pagamento=$19::jsonb where id=$1 and tipo=$20', [r.id, ...v, r.tipo])
  else await c.t.q('insert into app.regras (loja_id,nome,codigo,ativa,inicio,fim,dias,hora_ini,hora_fim,minimo,produtos,categorias,areas,desconto_tipo,desconto_valor,soma,limite_total,limite_cliente,pagamento,tipo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20)', [c.lojaId, ...v, r.tipo])
  await registrar(c, r.id ? 'Editou a regra' : 'Criou a regra', codigo ? `Cupom ${codigo}` : r.nome)
}
export async function ligarRegra(c: Ctx, alvo: string, ativa: boolean) {
  const [r] = await c.t.q('update app.regras set ativa = $2 where id = $1 returning nome', [ler(id, alvo), ativa === true])
  if (r) await registrar(c, ativa ? 'Ligou a regra' : 'Desligou a regra', r.nome)
}
export async function excluirRegra(c: Ctx, alvo: string) {
  const [r] = await c.t.q('delete from app.regras where id = $1 returning nome', [ler(id, alvo)])
  if (r) await registrar(c, 'Excluiu a regra', r.nome)
}

// Clientes ------------------------------------------------------------------------------
export type Cliente = { telefone: string; nome: string; pedidos: number; total: number; ultimo: string; bloqueado: boolean; contaId: string | null }
export const listarClientes = (t: Tx, busca = '') => t.q<Cliente>(`
  with base as (
    select cliente_telefone telefone, cliente_nome nome, criado_em quando, total, status from app.pedidos where cliente_telefone <> ''
    union all select telefone, nome, criado_em, 0, null from app.contas)
  select telefone, (array_agg(nome order by quando desc))[1] nome, count(*) filter (where status not in ('recusado','cancelado','expirado'))::int pedidos,
    coalesce(sum(total) filter (where status = 'concluido'), 0)::float8 total, max(quando)::text ultimo,
    exists (select 1 from app.bloqueados b where b.telefone = base.telefone) bloqueado, (select c.id from app.contas c where c.telefone = base.telefone order by c.criado_em limit 1) "contaId"
  from base group by telefone having $1 = '' or bool_or(nome ilike '%' || $1 || '%') or ($2 <> '' and telefone like '%' || $2 || '%') order by max(quando) desc limit 200`, [busca.trim(), digitos(busca)])
export async function bloquear(c: Ctx, telefone: string, valor: boolean) {
  const t = telefoneBr(String(telefone))
  if (!t) throw new Aviso('Telefone inválido.')
  if (valor) await c.t.q('insert into app.bloqueados (loja_id, telefone) values ($1,$2) on conflict do nothing', [c.lojaId, t])
  else await c.t.q('delete from app.bloqueados where telefone = $1', [t])
  await registrar(c, valor ? 'Bloqueou um telefone' : 'Desbloqueou um telefone', `final ${t.slice(-4)}`)
}
/** LGPD: apaga quem é a pessoa e mantém os valores, que a loja precisa para as contas dela. */
export async function apagarDadosDoCliente(c: Ctx, telefone: string) {
  const t = telefoneBr(String(telefone))
  if (!t) throw new Aviso('Telefone inválido.')
  const [aberto] = await c.t.q(`select 1 from app.pedidos where cliente_telefone = $1 and status not in ('concluido','recusado','cancelado','expirado') limit 1`, [t])
  if (aberto) throw new Aviso('Este cliente tem pedido em andamento. Encerre o pedido antes de apagar os dados.')
  await c.t.q(`update app.pedido_itens set observacao = '' where pedido_id in (select id from app.pedidos where cliente_telefone = $1)`, [t])
  await c.t.q(`update app.pedidos set cliente_nome = 'Cliente removido', cliente_telefone = '', endereco = null, observacao = '', motivo = '', alerta = '', entregador_token = null where cliente_telefone = $1`, [t])
  await c.t.q('delete from app.contas where telefone = $1', [t])
  await c.t.q('delete from app.bloqueados where telefone = $1', [t])
  await registrar(c, 'Apagou os dados de um cliente', `final ${t.slice(-4)}`)
}
export async function linkSenhaDoCliente(c: Ctx, contaId: string) {
  const [conta] = await c.t.q<{ id: string; nome: string; telefone: string }>('select id, nome, telefone from app.contas where id = $1', [ler(id, contaId)])
  if (!conta) throw new Aviso('Esta conta não existe mais.')
  await registrar(c, 'Gerou link de nova senha', `Cliente ${conta.nome}`)
  return conta
}

// Equipe: usuários são do sistema, por isso usam acesso próprio e conferem a loja em cada consulta. ------------------------
export type Membro = { id: string; nome: string; email: string; papel: Papel; temSenha: boolean }
export const listarEquipe = (lojaId: string) => comoSistema((t) => t.q<Membro>(`select u.id, u.nome, u.email, m.papel, u.senha_hash is not null "temSenha" from app.membros m join app.usuarios u on u.id = m.usuario_id where m.loja_id = $1 order by m.papel desc, u.nome`, [lojaId]))
const histSistema = (t: Tx, lojaId: string, autor: string, acao: string, detalhe: string) => t.q('insert into app.historico (loja_id, autor, acao, detalhe) values ($1,$2,$3,$4)', [lojaId, autor, acao, detalhe])

/** Só gera senha para quem é exclusivamente desta loja: senão, um lojista poderia tomar o acesso de outro. */
async function linkDeSenha(t: Tx, lojaId: string, usuarioId: string) {
  const [u] = await t.q(`select u.admin, (select count(*)::int from app.membros where usuario_id = u.id and loja_id <> $2) outras from app.usuarios u join app.membros m on m.usuario_id = u.id and m.loja_id = $2 where u.id = $1`, [usuarioId, lojaId])
  if (!u) throw new Aviso('Esta pessoa não faz parte da equipe.')
  if (u.admin || u.outras) throw new Aviso('Esta pessoa também usa outra loja. Peça a nova senha ao suporte do sistema.')
  return criarLinkSenha(t, 'usuario', usuarioId)
}
export async function convidar(lojaId: string, autor: string, bruto: unknown): Promise<{ token: string; nome: string }> {
  const d = ler(z.object({ nome: texto(60).min(2, 'Informe o nome.'), email: z.email('Informe um e-mail válido.').trim().toLowerCase(), papel: z.enum(['dono', 'atendente']) }), bruto)
  return comoSistema(async (t) => {
    const [existe] = await t.q('select u.id, exists (select 1 from app.membros where usuario_id = u.id and loja_id = $2) daqui from app.usuarios u where email = $1', [d.email, lojaId])
    if (existe) throw new Aviso(existe.daqui ? 'Esta pessoa já faz parte da equipe.' : 'Este e-mail já é usado em outra loja. Peça ao suporte do sistema para liberar aqui.')
    const [u] = await t.q<{ id: string }>('insert into app.usuarios (email, nome) values ($1,$2) returning id', [d.email, d.nome])
    await t.q('insert into app.membros (loja_id, usuario_id, papel) values ($1,$2,$3)', [lojaId, u.id, d.papel])
    await histSistema(t, lojaId, autor, 'Convidou para a equipe', `${d.nome} (${d.papel})`)
    return { token: await linkDeSenha(t, lojaId, u.id), nome: d.nome }
  })
}
export const novaSenhaMembro = (lojaId: string, autor: string, usuarioId: string) => comoSistema(async (t) => {
  const token = await linkDeSenha(t, lojaId, ler(id, usuarioId))
  await histSistema(t, lojaId, autor, 'Gerou link de nova senha', 'Equipe')
  return token
})
export const mudarMembro = (lojaId: string, autor: string, usuarioId: string, papel: Papel | null) => comoSistema(async (t) => {
  const alvo = ler(id, usuarioId)
  const novo = ler(z.enum(['dono', 'atendente']).nullable(), papel)
  const donos = await t.q(`select usuario_id from app.membros where loja_id = $1 and papel = 'dono' for update`, [lojaId])
  if (novo !== 'dono' && donos.length === 1 && donos[0].usuario_id === alvo) throw new Aviso('A loja precisa de pelo menos um dono.')
  if (novo) await t.q('update app.membros set papel = $3 where loja_id = $1 and usuario_id = $2', [lojaId, alvo, novo])
  else await t.q('delete from app.membros where loja_id = $1 and usuario_id = $2', [lojaId, alvo])
  const [u] = await t.q('select nome from app.usuarios where id = $1', [alvo])
  await histSistema(t, lojaId, autor, novo ? 'Mudou a função na equipe' : 'Removeu da equipe', `${u?.nome ?? ''}${novo ? ` agora é ${novo}` : ''}`)
})

// Importação ------------------------------------------------------------------------------
/** Junta as linhas do mesmo produto. Produto que já existe na categoria é atualizado e mantém foto e adicionais. */
export async function importarProdutos(c: Ctx, texto: string): Promise<{ novos: number; atualizados: number }> {
  if (typeof texto !== 'string' || texto.length > 700_000) throw new Aviso('A planilha é grande demais. Divida em partes.')
  const { linhas } = lerProdutos(texto)
  if (!linhas.length) throw new Aviso('Nenhuma linha válida para importar.')
  if (linhas.length > 1000) throw new Aviso('Importe até 1.000 linhas por vez.')
  const d = await lerTudo(c.t)
  const categorias = new Map(d.categorias.map((x) => [semAcento(x.nome), x.id]))
  const grupos = Map.groupBy(linhas, (l) => `${semAcento(l.categoria)}|${semAcento(l.nome)}`)
  let novos = 0
  let atualizados = 0
  for (const g of grupos.values()) {
    const p = g[0]
    let categoriaId = categorias.get(semAcento(p.categoria))
    if (!categoriaId) categorias.set(semAcento(p.categoria), (categoriaId = await salvarCategoria(c, { id: null, nome: p.categoria })))
    const antes = d.produtos.find((x) => x.categoriaId === categoriaId && semAcento(x.nome) === semAcento(p.nome))
    const comVariacao = g.filter((l) => l.variacao)
    // O que já existe e não veio na planilha continua como está: importar nunca apaga tamanho, cor nem estoque.
    const nomes = [...new Set([...(antes?.eixos ?? []).map((e) => e.nome), ...comVariacao.flatMap((l) => Object.keys(l.variacao!))])]
    const eixos = nomes.map((nome) => {
      const antigos = antes?.eixos.find((e) => e.nome === nome)?.valores ?? []
      const vindos = comVariacao.map((l) => l.variacao![nome] ?? 'Único')
      return { nome, valores: [...new Set([...antigos, ...vindos, ...(antes?.variacoes.length && !antigos.length ? ['Único'] : [])])] }
    })
    const noPadrao = (o: Record<string, string>) => chaveDe(Object.fromEntries(nomes.map((n) => [n, o[n] ?? 'Único'])))
    const variacoes = combinar(eixos).map((opcoes) => {
      const l = comVariacao.find((x) => noPadrao(x.variacao!) === chaveDe(opcoes))
      const v = antes?.variacoes.find((x) => noPadrao(x.opcoes) === chaveDe(opcoes))
      // Combinação que não está na planilha nem no catálogo não é vendida.
      const estoque = l ? (l.estoque ?? v?.estoque ?? null) : v ? v.estoque : 0
      return { id: v?.id ?? null, opcoes, preco: l ? (l.preco === p.preco ? null : l.preco) : (v?.preco ?? null), estoque, estoqueVisto: v?.estoque ?? null, esgotado: v?.esgotado ?? false }
    })
    await salvarProduto(c, {
      id: antes?.id ?? null, categoriaId, nome: p.nome, descricao: p.descricao || antes?.descricao || '', preco: p.preco, imagem: antes?.imagem ?? null, destaque: antes?.destaque ?? false, ativo: antes?.ativo ?? true, esgotado: antes?.esgotado ?? false,
      permiteObs: antes?.permiteObs ?? true, estoque: p.estoque ?? antes?.estoque ?? null, estoqueVisto: antes?.estoque ?? null, eixos, variacoes, grupos: antes?.grupos ?? [],
    })
    if (antes) atualizados++
    else novos++
  }
  return { novos, atualizados }
}
