// Dá acesso de administração a um e-mail e mostra o link para criar a senha.
// Uso: npm run admin:criar -- --publicado "Seu nome" voce@exemplo.com
import { sair } from './ambiente'
import { banco, comoSistema } from '@/lib/banco/conexao'
import { urlBase } from '@/lib/links'
import { criarLinkSenha } from '@/lib/seguranca'

const [nome, email] = process.argv.slice(2).map((x) => x.trim())
if (!nome || !/^\S+@\S+\.\S+$/.test(email ?? '')) sair('Uso: iniciar.mjs admin --publicado "Seu nome" voce@exemplo.com')
const token = await comoSistema(async (t) => {
  const [u] = await t.q<{ id: string }>('insert into app.usuarios (email, nome, admin) values ($1,$2,true) on conflict (email) do update set admin = true returning id', [email.toLowerCase(), nome])
  return criarLinkSenha(t, 'usuario', u.id)
})
await (await banco()).fechar()
sair(`Acesso criado. Abra este link em até 3 dias para escolher a senha. Ele vale uma vez só:\n${urlBase()}/senha/${token}`, 0)
