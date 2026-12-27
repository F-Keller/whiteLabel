'use client'
import { useState } from 'react'
import { apagarCliente, bloquear, senhaDoCliente } from '@/app/painel/[slug]/acoes'
import { IconeWhatsapp } from '@/components/ui/Icone'
import { reais } from '@/lib/dinheiro'
import type { Cliente } from '@/lib/painel'
import { mostrarTelefone } from '@/lib/texto'
import { linkWhatsapp } from '@/lib/whatsapp'
import { Aviso, Confirmar, Pagina, useAcao } from './campos'
import { useCentral } from './Central'
import { LinkSenha } from './Equipe'

export function Clientes({ clientes, busca }: { clientes: Cliente[]; busca: string }) {
  const { loja, papel } = useCentral()
  const [aberto, setAberto] = useState('')
  const [link, setLink] = useState<{ nome: string; link: string; telefone: string } | null>(null)
  const { indo, recado, executar } = useAcao()
  return (
    <Pagina titulo="Clientes" descricao="Quem já pediu ou criou conta na sua loja.">
      <form className="mb-4 flex max-w-md gap-2"><input type="search" name="busca" defaultValue={busca} className="campo" placeholder="Nome ou telefone" aria-label="Buscar cliente" /><button className="botao-linha">Buscar</button></form>
      <div className="mb-3 space-y-3 empty:hidden">{link && <LinkSenha {...link} />}<Aviso recado={recado} /></div>
      <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">
        {clientes.map((c) => (
          <li key={c.telefone}>
            <button type="button" aria-expanded={aberto === c.telefone} onClick={() => setAberto(aberto === c.telefone ? '' : c.telefone)} className="grid w-full grid-cols-[1fr_auto] gap-x-4 p-4 text-left hover:bg-fundo"><span><strong>{c.nome}</strong>{c.bloqueado && <span className="ml-2 rounded bg-[var(--via-rosa)] px-2 py-0.5 text-sm font-semibold">Bloqueado</span>}<span className="block text-sm text-tinta2">{mostrarTelefone(c.telefone)}{c.contaId && ', tem conta'}</span></span><span className="text-right"><strong>{reais(c.total)}</strong><span className="block text-sm text-tinta2">{c.pedidos} {c.pedidos === 1 ? 'pedido' : 'pedidos'}</span></span></button>
            {aberto === c.telefone && (
              <div className="flex flex-wrap gap-2 px-4 pb-4">
                <a className="botao-linha" href={linkWhatsapp(c.telefone)} target="_blank" rel="noreferrer"><IconeWhatsapp />Chamar</a>
                {!loja.leitura && <>
                  <button type="button" className="botao-linha" disabled={indo} onClick={() => executar(() => bloquear(loja.slug, c.telefone, !c.bloqueado), c.bloqueado ? 'Telefone desbloqueado' : 'Telefone bloqueado')}>{c.bloqueado ? 'Desbloquear' : 'Bloquear pedidos'}</button>
                  {papel === 'dono' && c.contaId && <button type="button" className="botao-linha" disabled={indo} onClick={() => executar(() => senhaDoCliente(loja.slug, c.contaId!), '', setLink)}>Nova senha</button>}
                  {papel === 'dono' && <Confirmar pergunta="Apagar nome, telefone e endereço? Não dá para desfazer." sim="Apagar" acao={() => executar(() => apagarCliente(loja.slug, c.telefone), 'Dados apagados')}>Apagar dados (LGPD)</Confirmar>}
                </>}
              </div>
            )}
          </li>
        ))}
        {!clientes.length && <li className="p-6 text-tinta2">{busca ? 'Ninguém encontrado com essa busca.' : 'Os clientes aparecem aqui depois do primeiro pedido.'}</li>}
      </ul>
    </Pagina>
  )
}
