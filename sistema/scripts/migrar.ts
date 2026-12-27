// Cria ou atualiza as tabelas no banco de DATABASE_URL. Pode rodar quantas vezes quiser.
import { sair } from './ambiente'
import { banco, migrar, modoLocal } from '@/lib/banco/conexao'

if (modoLocal()) sair('O banco deste computador se atualiza sozinho quando o sistema abre. Para o banco da internet, use: iniciar.mjs migrar --publicado (veja docs/publicar.md)', 0)
const b = await banco()
await migrar(b)
await b.fechar()
console.log('Banco atualizado.')
