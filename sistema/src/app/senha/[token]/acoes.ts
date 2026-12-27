'use server'
import { Aviso, responder } from '@/lib/acao'
import { usarLinkSenha } from '@/lib/seguranca'

export const criarSenha = async (token: string, senha: string) => responder(async () => {
  if (typeof senha !== 'string' || senha.length < 8 || senha.length > 200) throw new Aviso('A senha precisa de pelo menos 8 caracteres.')
  if (!(await usarLinkSenha(String(token), senha))) throw new Aviso('Este link não vale mais. Peça um novo.')
})
