'use client'
import { useState } from 'react'
import { convidar, mudarMembro, novaSenhaMembro } from '@/app/painel/[slug]/acoes'
import { Copiar } from '@/components/ui/Copiar'
import { IconeWhatsapp } from '@/components/ui/Icone'
import type { Membro } from '@/lib/painel'
import type { Papel } from '@/lib/tipos'
import { linkWhatsapp } from '@/lib/whatsapp'
import { Aviso, Bloco, Campo, Confirmar, Pagina, useAcao } from './campos'
import { useCentral } from './Central'

/** Link de senha pronto para enviar. Aparece uma vez só, porque o sistema guarda apenas o resumo dele. */
export function LinkSenha({ nome, link, telefone = '' }: { nome: string; link: string; telefone?: string }) {
  return <div className="space-y-2 rounded-loja bg-[var(--via-verde)] p-4"><p><strong>Link de senha de {nome}.</strong> Vale por 3 dias e funciona uma vez. Envie só para essa pessoa: quem abrir cria a senha.</p><div className="flex flex-wrap gap-2"><Copiar texto={link}>Copiar link</Copiar><a className="botao-linha" target="_blank" rel="noreferrer" href={linkWhatsapp(telefone, `Olá, ${nome}! Crie sua senha neste link: ${link}`)}><IconeWhatsapp />Enviar</a></div></div>
}
export function Equipe({ membros, eu }: { membros: Membro[]; eu: string }) {
  const { loja } = useCentral()
  const [f, setF] = useState<{ nome: string; email: string; papel: Papel }>({ nome: '', email: '', papel: 'atendente' })
  const [link, setLink] = useState<{ nome: string; link: string } | null>(null)
  const { indo, recado, executar } = useAcao()
  return (
    <Pagina titulo="Equipe" descricao="Atendentes cuidam dos pedidos e marcam produtos esgotados. Preços, promoções e configurações ficam só com os donos.">
      <div className="mb-4 space-y-3 empty:hidden">{link && <LinkSenha {...link} />}<Aviso recado={recado} /></div>
      <ul className="mb-6 divide-y divide-linha overflow-hidden rounded-loja bg-papel">
        {membros.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-3 p-4"><span className="mr-auto"><strong>{x.nome}</strong>{x.id === eu && ' (você)'}<span className="block text-sm text-tinta2">{x.email}{!x.temSenha && ', ainda não criou a senha'}</span></span>
            <select className="campo w-auto" aria-label={`Função de ${x.nome}`} value={x.papel} disabled={indo || loja.leitura} onChange={(e) => executar(() => mudarMembro(loja.slug, x.id, e.target.value as Papel), 'Função alterada')}><option value="dono">Dono</option><option value="atendente">Atendente</option></select>
            {!loja.leitura && x.id !== eu && <><button type="button" className="botao-linha" disabled={indo} onClick={() => executar(() => novaSenhaMembro(loja.slug, x.id), '', (l) => setLink({ nome: x.nome, link: l }))}>Nova senha</button><Confirmar pergunta={`Remover ${x.nome}?`} sim="Remover" acao={() => executar(() => mudarMembro(loja.slug, x.id, null), 'Pessoa removida')}>Remover</Confirmar></>}
          </li>
        ))}
      </ul>
      {!loja.leitura && <Bloco titulo="Convidar"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); executar(() => convidar(loja.slug, f), 'Convite criado', (d) => { setLink(d); setF({ nome: '', email: '', papel: 'atendente' }) }) }}>
        <div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Nome"><input className="campo" required maxLength={60} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Campo><Campo rotulo="E-mail" ajuda="Usado para entrar. O sistema não envia e-mail."><input className="campo" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo></div>
        <Campo rotulo="Função" className="max-w-56"><select className="campo" value={f.papel} onChange={(e) => setF({ ...f, papel: e.target.value as Papel })}><option value="atendente">Atendente</option><option value="dono">Dono</option></select></Campo>
        <button className="botao-cheio" disabled={indo}>Criar convite</button>
      </form></Bloco>}
    </Pagina>
  )
}
