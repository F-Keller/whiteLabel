'use client'
import { useState } from 'react'
import { Aviso, useAcao } from '@/components/painel/campos'
import { criarSenha } from './acoes'

export function NovaSenha({ token, destino }: { token: string; destino: string }) {
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [pronto, setPronto] = useState(false)
  const { indo, recado, executar } = useAcao()
  if (pronto) return <><h1 className="text-2xl font-bold">Senha criada</h1><p className="my-3 text-tinta2">Agora é só entrar com seu e-mail e a senha nova.</p><a className="botao-cheio w-full" href={destino}>Entrar</a></>
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); executar(() => criarSenha(token, senha), '', () => setPronto(true)) }}>
      <h1 className="text-2xl font-bold">Crie sua senha</h1>
      <label className="block"><span className="rotulo">Senha nova</span><input className="campo" type={ver ? 'text' : 'password'} minLength={8} maxLength={200} required autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} /><span className="mt-1 block text-sm text-tinta2">Pelo menos 8 caracteres. Uma frase curta é fácil de lembrar e difícil de adivinhar.</span></label>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-[var(--primaria)]" checked={ver} onChange={(e) => setVer(e.target.checked)} />Mostrar a senha</label>
      <Aviso recado={recado} />
      <button className="botao-cheio w-full" disabled={indo}>Salvar senha</button>
    </form>
  )
}
