// Local: recria as lojas de demonstração do zero, guardando o banco anterior em outra pasta.
// Com DATABASE_URL: cria as duas lojas de demonstração em um banco que ainda não tem loja nenhuma. Não cria acessos.
import { existsSync, renameSync } from 'node:fs'
import { sair } from './ambiente'
import { banco, modoLocal } from '@/lib/banco/conexao'
import { criarDemonstracoes } from '@/lib/demo/criar'

if (modoLocal()) {
  if (existsSync('.dados/banco')) {
    const guardado = `.dados/banco-anterior-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`
    try { renameSync('.dados/banco', guardado) } catch { sair('O sistema está aberto. Pare o sistema e rode de novo.') }
    console.log(`Banco anterior guardado em ${guardado}`)
  }
  await (await banco()).fechar()
  sair('Lojas de demonstração criadas.', 0)
}
const b = await banco()
const criou = await criarDemonstracoes(b)
await b.fechar()
sair(criou ? 'Lojas de demonstração criadas: /burger-do-ze e /varal' : 'Este banco já tem lojas. Crie a demonstração pelo painel: Administração, Nova loja, Loja de demonstração.', 0)
