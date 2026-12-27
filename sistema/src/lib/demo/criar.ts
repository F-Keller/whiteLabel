import type { Banco } from '@/lib/banco/conexao'
import { criarLoja } from '@/lib/lojas'
import { criarHash } from '@/lib/seguranca'
import { historicoFicticio } from './historico'
import { capaLanches, capaVaral, logo, paraWebp } from './ilustracoes'

/** Só existem no banco local deste computador. Nunca são criados quando há DATABASE_URL. */
export const ACESSOS_TESTE = [
  { nome: 'Administração', email: 'admin@teste.local', senha: 'balcao-admin', papel: 'Você: cria e controla as lojas' },
  { nome: 'Zé', email: 'ze@teste.local', senha: 'balcao-ze', papel: 'Dono do Burger do Zé' },
  { nome: 'Bia', email: 'bia@teste.local', senha: 'balcao-bia', papel: 'Atendente do Burger do Zé' },
  { nome: 'Lia', email: 'lia@teste.local', senha: 'balcao-lia', papel: 'Dona da Varal' },
]

export async function criarDemonstracoes(b: Banco, op: { acessosDeTeste?: boolean } = {}): Promise<boolean> {
  const [existe] = await b.tx((t) => t.q('select 1 from app.lojas limit 1'))
  if (existe) return false
  const senhas = op.acessosDeTeste ? await Promise.all(ACESSOS_TESTE.map((a) => criarHash(a.senha))) : []
  await b.tx(async (t) => {
    const ze = await criarLoja(t, {
      slug: 'burger-do-ze', nome: 'Burger do Zé', descricao: 'Lanche de chapa, feito na hora, desde 1998.', segmento: 'lancheria', demonstracao: true, exemplos: true,
      capa: await paraWebp(capaLanches()), logo: await paraWebp(logo('BZ', '#c8102e', '#ffc21a')),
    })
    const varal = await criarLoja(t, {
      slug: 'varal', nome: 'Varal', descricao: 'Roupa boa de usar, lavar e usar de novo.', segmento: 'moda', demonstracao: true, exemplos: true,
      capa: await paraWebp(capaVaral()), logo: await paraWebp(logo('V', '#27408b', '#ffffff')),
    })
    // Sem WhatsApp cadastrado: o botão abre a lista de contatos. A chave Pix é o exemplo do manual do Banco Central.
    const empresa = (razao: string) => JSON.stringify({ razao, cnpj: '', endereco: 'Rua de exemplo, 100, Centro', cidade: 'Canoas', uf: 'RS' })
    for (const [id, razao, aviso] of [[ze, 'Burger do Zé (loja de demonstração)', 'Terça tem X-Salada por R$ 24,00'], [varal, 'Varal (loja de demonstração)', '10% de desconto acima de R$ 300,00']])
      await t.q(`update app.lojas set empresa = $2::jsonb, textos = $3::jsonb, aceita_fora_horario = true,
        pagamentos = jsonb_set(jsonb_set(pagamentos, '{entrega,pix}', 'true'), '{retirada,pix}', 'true'),
        pix = '{"ativo": true, "chave": "123e4567-e12b-12d3-a456-426655440000", "nome": "Loja Demonstracao", "cidade": "Canoas"}' where id = $1`, [id, empresa(razao), JSON.stringify({ aviso })])
    await historicoFicticio(t, ze, { dias: 95, porDia: 9, horas: [18, 19, 19, 20, 20, 20, 21, 21, 22, 23], cupom: 'BEMVINDO10', percentual: 10 })
    await historicoFicticio(t, varal, { dias: 95, porDia: 4, horas: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21], cupom: 'PRIMEIRA15', percentual: 15 })
    await t.q(`insert into app.planos (nome, preco, descricao) values ('Mensal', 9900, 'Exemplo: pago todo mês'), ('Anual', 7900, 'Exemplo: valor por mês, pago uma vez por ano')`)
    if (!op.acessosDeTeste) return
    const ids: string[] = []
    for (const [n, a] of ACESSOS_TESTE.entries())
      ids.push((await t.q('insert into app.usuarios (email, nome, senha_hash, admin) values ($1,$2,$3,$4) returning id', [a.email, a.nome, senhas[n], n === 0]))[0].id)
    await t.q(`insert into app.membros values ($1,$2,'dono'), ($1,$3,'atendente'), ($4,$5,'dono')`, [ze, ids[1], ids[2], varal, ids[3]])
  })
  return true
}
