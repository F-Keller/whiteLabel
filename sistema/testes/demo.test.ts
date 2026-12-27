import { expect, it } from 'vitest'
import { criarDemonstracoes } from '@/lib/demo/criar'
import { acharLoja, carregarVitrine } from '@/lib/vitrine'
import { bancoDeTeste } from './apoio'

it('as demonstrações abrem com catálogo próprio e sem dados sigilosos', async () => {
  const b = await bancoDeTeste()
  await criarDemonstracoes(b)
  await criarDemonstracoes(b)
  const [ze, varal] = await Promise.all(['burger-do-ze', 'varal'].map(async (s) => carregarVitrine((await acharLoja(s))!.id)))
  expect(ze.dados.produtos.map((p) => p.nome)).toContain('X-Salada')
  expect(varal.dados.produtos.map((p) => p.nome)).not.toContain('X-Salada')
  expect(varal.dados.produtos.find((p) => p.nome === 'Vestido Poá')!.variacoes.map((v) => v.esgotado)).toEqual([false, false, false, true])
  const enviado = JSON.stringify([ze.dados, varal.dados])
  for (const segredo of ['BEMVINDO10', '123e4567']) expect(enviado).not.toContain(segredo)
  expect(await b.tx((t) => t.q('select count(*)::int n from app.usuarios'))).toEqual([{ n: 0 }])
})
