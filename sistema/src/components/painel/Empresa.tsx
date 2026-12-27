'use client'
import { useState } from 'react'
import { salvarEmpresa } from '@/app/painel/[slug]/acoes'
import { digitos, mostrarTelefone } from '@/lib/texto'
import { linkWhatsapp } from '@/lib/whatsapp'
import { BarraSalvar, Bloco, Campo, Pagina, useAcao } from './campos'

type F = { whatsapp: string; telefone: string; email: string; empresa: Record<'razao' | 'cnpj' | 'endereco' | 'cidade' | 'uf', string>; politicas: { trocas: string; privacidade: string } }
export function Empresa({ slug, inicial, padrao }: { slug: string; inicial: F; padrao: F['politicas'] }) {
  const [f, setF] = useState(inicial)
  const { indo, recado, executar } = useAcao()
  const m = (x: Partial<F>) => setF((a) => ({ ...a, ...x }))
  const e = (x: Partial<F['empresa']>) => m({ empresa: { ...f.empresa, ...x } })
  const fone = (v: string) => mostrarTelefone(digitos(v).slice(0, 11))
  return (
    <Pagina titulo="Contato e empresa">
      <form onSubmit={(x) => { x.preventDefault(); executar(() => salvarEmpresa(slug, f), 'Dados salvos') }}>
        <Bloco titulo="Contato" descricao="Os pedidos chegam neste WhatsApp.">
          <Campo rotulo="WhatsApp que recebe os pedidos" ajuda={digitos(f.whatsapp).length >= 10 ? <a className="font-semibold text-destaque underline" href={linkWhatsapp(digitos(f.whatsapp), 'Teste de pedido')} target="_blank" rel="noreferrer">Testar este número</a> : 'Com DDD.'}><input className="campo" type="tel" value={f.whatsapp} onChange={(x) => m({ whatsapp: fone(x.target.value) })} placeholder="(51) 90000-0000" /></Campo>
          <div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Telefone (opcional)"><input className="campo" type="tel" value={f.telefone} onChange={(x) => m({ telefone: fone(x.target.value) })} /></Campo><Campo rotulo="E-mail (opcional)"><input className="campo" type="email" value={f.email} onChange={(x) => m({ email: x.target.value })} /></Campo></div>
        </Bloco>
        <Bloco titulo="Empresa" descricao="Aparece no rodapé da loja. A lei do comércio eletrônico pede nome, CNPJ ou CPF, endereço e contato à vista do cliente.">
          <div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Nome empresarial"><input className="campo" maxLength={100} value={f.empresa.razao} onChange={(x) => e({ razao: x.target.value })} /></Campo><Campo rotulo="CNPJ"><input className="campo" inputMode="numeric" maxLength={20} value={f.empresa.cnpj} onChange={(x) => e({ cnpj: x.target.value })} /></Campo></div>
          <Campo rotulo="Endereço" ajuda="Também aparece para quem escolhe retirar na loja."><input className="campo" maxLength={160} value={f.empresa.endereco} onChange={(x) => e({ endereco: x.target.value })} /></Campo>
          <div className="grid grid-cols-[1fr_6rem] gap-4"><Campo rotulo="Cidade"><input className="campo" maxLength={60} value={f.empresa.cidade} onChange={(x) => e({ cidade: x.target.value })} /></Campo><Campo rotulo="Estado"><input className="campo uppercase" maxLength={2} value={f.empresa.uf} onChange={(x) => e({ uf: x.target.value.toUpperCase() })} /></Campo></div>
        </Bloco>
        <Bloco titulo="Trocas e privacidade" descricao="Vazio, o sistema usa o texto padrão mostrado em cinza. Peça a um advogado para revisar antes de divulgar a loja.">
          {(['trocas', 'privacidade'] as const).map((k) => <Campo key={k} rotulo={k === 'trocas' ? 'Trocas e devoluções' : 'Privacidade'}><textarea className="campo min-h-44" maxLength={6000} placeholder={padrao[k]} value={f.politicas[k]} onChange={(x) => m({ politicas: { ...f.politicas, [k]: x.target.value } })} /></Campo>)}
        </Bloco>
        <BarraSalvar indo={indo} recado={recado}>Salvar dados</BarraSalvar>
      </form>
    </Pagina>
  )
}
