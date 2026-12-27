'use client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { digitos, mostrarCep, mostrarTelefone } from '@/lib/texto'
import type { Endereco } from '@/lib/tipos'
import { enderecoTexto } from '@/lib/whatsapp'
import { criar, entrar, salvarEnderecos } from './acoes'

export function EntrarOuCriar({ slug, ajuda }: { slug: string; ajuda: string }) {
  const [novo, setNovo] = useState(false)
  const [erro, setErro] = useState('')
  const [telefone, setTelefone] = useState('')
  const [indo, iniciar] = useTransition()
  const router = useRouter()
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const dados = Object.fromEntries(new FormData(e.currentTarget))
    iniciar(async () => {
      const r = await (novo ? criar : entrar)(slug, dados)
      if (r.ok) router.refresh()
      else setErro(r.erro)
    })
  }
  return (
    <form onSubmit={enviar} className="space-y-4">
      {novo && <><label className="block"><span className="rotulo">Seu nome</span><input name="nome" className="campo" autoComplete="name" required /></label>
        <label className="block"><span className="rotulo">Seu WhatsApp</span><input name="telefone" type="tel" className="campo" autoComplete="tel-national" required value={telefone} onChange={(e) => setTelefone(mostrarTelefone(digitos(e.target.value).slice(0, 11)))} /></label></>}
      <label className="block"><span className="rotulo">E-mail</span><input name="email" type="email" className="campo" autoComplete="email" required /></label>
      <label className="block"><span className="rotulo">Senha</span><input name="senha" type="password" className="campo" minLength={8} autoComplete={novo ? 'new-password' : 'current-password'} required /></label>
      {erro && <p role="alert" className="font-semibold text-destaque">{erro}</p>}
      <button className="botao-cheio w-full" disabled={indo}>{novo ? 'Criar conta' : 'Entrar'}</button>
      <div className="flex justify-between gap-4"><button type="button" className="min-h-11 font-semibold underline" onClick={() => { setNovo(!novo); setErro('') }}>{novo ? 'Já tenho conta' : 'Criar uma conta'}</button>{!novo && <a className="min-h-11 content-center underline" href={ajuda} target="_blank" rel="noreferrer">Esqueci a senha</a>}</div>
    </form>
  )
}

const VAZIO = { cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', referencia: '' }
export function Enderecos({ slug, inicial }: { slug: string; inicial: Endereco[] }) {
  const [lista, setLista] = useState(inicial)
  const [novo, setNovo] = useState<Endereco | null>(null)
  const [erro, setErro] = useState('')
  const [indo, iniciar] = useTransition()
  const salvar = (l: Endereco[]) => iniciar(async () => {
    const r = await salvarEnderecos(slug, l)
    if (!r.ok) return setErro('Preencha rua, número, bairro, cidade e estado.')
    setLista(l); setNovo(null); setErro('')
  })
  return (
    <div className="space-y-3">
      <ul className="space-y-2">{lista.map((e, i) => <li key={i} className="flex items-center justify-between gap-3 rounded-loja bg-papel p-4">{enderecoTexto(e)}<button type="button" className="min-h-11 font-semibold underline" disabled={indo} onClick={() => salvar(lista.filter((_, n) => n !== i))}>Excluir</button></li>)}</ul>
      {novo ? (
        <form className="grid grid-cols-6 gap-3 rounded-loja bg-papel p-4" onSubmit={(e) => { e.preventDefault(); salvar([...lista, novo]) }}>
          {([['cep', 'CEP', 6], ['rua', 'Rua', 4], ['numero', 'Número', 2], ['complemento', 'Complemento', 6], ['bairro', 'Bairro', 6], ['cidade', 'Cidade', 4], ['uf', 'Estado', 2]] as const).map(([k, t, n]) => <label key={k} className={{ 2: 'col-span-2', 4: 'col-span-4', 6: 'col-span-6' }[n]}><span className="rotulo">{t}</span><input className="campo" maxLength={k === 'uf' ? 2 : 120} value={k === 'cep' ? mostrarCep(novo.cep) : novo[k]} onChange={(e) => setNovo({ ...novo, [k]: k === 'cep' ? digitos(e.target.value).slice(0, 8) : k === 'uf' ? e.target.value.toUpperCase() : e.target.value })} /></label>)}
          {erro && <p role="alert" className="col-span-6 font-semibold text-destaque">{erro}</p>}
          <button className="botao-cheio col-span-4" disabled={indo}>Salvar endereço</button><button type="button" className="botao-linha col-span-2" onClick={() => setNovo(null)}>Cancelar</button>
        </form>
      ) : <button type="button" className="botao-linha" onClick={() => setNovo(VAZIO)}>Adicionar endereço</button>}
    </div>
  )
}

export function Excluir({ acao }: { acao: () => Promise<void> }) {
  const [certeza, setCerteza] = useState(false)
  return (
    <section className="border-t border-linha pt-6">
      {!certeza ? <button type="button" className="underline" onClick={() => setCerteza(true)}>Excluir minha conta</button> : (
        <form action={acao} className="space-y-3"><p>Sua conta e seus endereços salvos serão apagados e isso não pode ser desfeito. Os pedidos já feitos continuam no registro da loja; para apagar seus dados deles, fale com a loja.</p><div className="flex gap-2"><button className="botao-cheio">Excluir conta</button><button type="button" className="botao-linha" onClick={() => setCerteza(false)}>Manter conta</button></div></form>
      )}
    </section>
  )
}
