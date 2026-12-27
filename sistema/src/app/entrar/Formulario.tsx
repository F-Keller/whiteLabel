'use client'
import { useActionState } from 'react'
import { entrar } from './acoes'

export function Formulario() {
  const [r, acao, indo] = useActionState(entrar, null)
  return (
    <form action={acao} className="space-y-4">
      <label className="block"><span className="rotulo">E-mail</span><input className="campo" name="email" type="email" autoComplete="username" required /></label>
      <label className="block"><span className="rotulo">Senha</span><input className="campo" name="senha" type="password" autoComplete="current-password" required /></label>
      {r && !r.ok && <p role="alert" className="rounded-loja bg-[var(--via-rosa)] px-3 py-2 font-semibold">{r.erro}</p>}
      <button className="botao-cheio w-full" disabled={indo}>{indo ? 'Entrando' : 'Entrar'}</button>
      <p className="text-sm text-tinta2">Esqueceu a senha? Peça um link novo ao dono da loja ou ao suporte do sistema.</p>
    </form>
  )
}
