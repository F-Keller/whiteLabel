'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { adicionarPessoa, excluirDemo, mudarLink, registrarPagamento, salvarCobranca, senhaDaPessoa, suspender } from '@/app/admin/acoes'
import { Aviso, Bloco, Campo, Confirmar, Dinheiro, Interruptor, useAcao } from '@/components/painel/campos'
import { LinkSenha } from '@/components/painel/Equipe'
import { Icone } from '@/components/ui/Icone'
import type { detalheLoja, Plano } from '@/lib/admin'
import { reais } from '@/lib/dinheiro'
import type { Papel } from '@/lib/tipos'
import { dia, Selo } from './Lojas'

type D = NonNullable<Awaited<ReturnType<typeof detalheLoja>>>
export function DetalheLoja({ loja, membros, pagamentos, antigos, planos, link, sugestao }: D & { planos: Plano[]; link: string; sugestao: string }) {
  const router = useRouter()
  const [slug, setSlug] = useState(loja.slug)
  const [cob, setCob] = useState({ planoId: loja.planoId, testeAte: loja.testeAte, venceEm: loja.venceEm, demonstracao: loja.demonstracao })
  const [pag, setPag] = useState<{ valor: number | null; valeAte: string }>({ valor: planos.find((p) => p.id === loja.planoId)?.preco ?? null, valeAte: sugestao })
  const [pessoa, setPessoa] = useState<{ nome: string; email: string; papel: Papel }>({ nome: '', email: '', papel: 'dono' })
  const [senha, setSenha] = useState<{ nome: string; link: string } | null>(null)
  const { indo, recado, executar } = useAcao()
  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 font-semibold"><Icone nome="voltar" />Lojas</Link>
      <header className="mb-5 mt-1 flex flex-wrap items-center gap-3"><h1 className="mr-auto text-3xl font-bold tracking-tight">{loja.nome}</h1><Selo l={loja} /><a className="botao-linha" href={link} target="_blank" rel="noreferrer">Ver loja</a><Link className="botao-cheio" href={`/painel/${loja.slug}`}>Abrir painel</Link></header>
      <div className="mb-4 empty:hidden"><Aviso recado={recado} /></div>
      <Bloco titulo="Mensalidade" descricao="Você recebe por fora e registra aqui. Depois do vencimento há 5 dias de tolerância, e então a loja é suspensa sozinha.">
        {!loja.demonstracao && <form className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); executar(() => registrarPagamento(loja.id, pag), 'Pagamento registrado') }}><Campo rotulo="Valor recebido"><Dinheiro required valor={pag.valor} aoMudar={(valor) => setPag({ ...pag, valor })} /></Campo><Campo rotulo="Vale até"><input type="date" required className="campo" value={pag.valeAte} onChange={(e) => setPag({ ...pag, valeAte: e.target.value })} /></Campo><button className="botao-cheio" disabled={indo}>Registrar pagamento</button></form>}
        {pagamentos.length > 0 && <ul className="divide-y divide-linha border-t border-linha">{pagamentos.map((p) => <li key={p.id} className="flex justify-between py-2"><span>Vale até {dia(p.valeAte)}<span className="block text-sm text-tinta2">Registrado em {dia(p.em)} por {p.por}</span></span><strong>{reais(p.valor)}</strong></li>)}</ul>}
        <form className="space-y-4 border-t border-linha pt-4" onSubmit={(e) => { e.preventDefault(); executar(() => salvarCobranca(loja.id, cob), 'Plano salvo') }}>
          <div className="grid gap-4 sm:grid-cols-3"><Campo rotulo="Plano"><select className="campo" value={cob.planoId ?? ''} onChange={(e) => setCob({ ...cob, planoId: e.target.value || null })}><option value="">Sem plano</option>{planos.filter((p) => p.ativo || p.id === cob.planoId).map((p) => <option key={p.id} value={p.id}>{p.nome}, {reais(p.preco)}</option>)}</select></Campo><Campo rotulo="Teste até"><input type="date" className="campo" value={cob.testeAte ?? ''} onChange={(e) => setCob({ ...cob, testeAte: e.target.value || null })} /></Campo><Campo rotulo="Vence em"><input type="date" className="campo" value={cob.venceEm ?? ''} onChange={(e) => setCob({ ...cob, venceEm: e.target.value || null })} /></Campo></div>
          <Interruptor rotulo="Loja de demonstração" detalhe="Desligue quando o cliente contratar: ela vira uma loja comum." ligado={cob.demonstracao} aoMudar={(demonstracao) => setCob({ ...cob, demonstracao })} />
          <button className="botao-linha" disabled={indo}>Salvar plano e datas</button>
        </form>
      </Bloco>
      <Bloco titulo="Link" descricao="Ao mudar, o endereço antigo continua funcionando e leva para o novo.">
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); executar(() => mudarLink(loja.id, slug), 'Link alterado') }}><input className="campo max-w-xs" aria-label="Link da loja" required maxLength={50} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} /><button className="botao-linha" disabled={indo || slug === loja.slug}>Mudar link</button></form>
        {antigos.length > 0 && <p className="text-sm text-tinta2">Links antigos: {antigos.join(', ')}</p>}
      </Bloco>
      <Bloco titulo="Pessoas">
        {senha && <LinkSenha {...senha} />}
        <ul className="divide-y divide-linha">{membros.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-3 py-2"><span className="mr-auto"><strong>{x.nome}</strong> ({x.papel})<span className="block text-sm text-tinta2">{x.email}{!x.temSenha && ', ainda não criou a senha'}</span></span><button type="button" className="botao-linha" disabled={indo} onClick={() => executar(() => senhaDaPessoa(loja.id, x.id), '', (l) => setSenha({ nome: x.nome, link: l }))}>Nova senha</button></li>)}{!membros.length && <li className="text-tinta2">Ninguém ainda.</li>}</ul>
        <form className="grid items-end gap-3 border-t border-linha pt-4 sm:grid-cols-[1fr_1fr_9rem_auto]" onSubmit={(e) => { e.preventDefault(); executar(() => adicionarPessoa(loja.id, pessoa), 'Pessoa adicionada', (l) => { if (l) setSenha({ nome: pessoa.nome, link: l }); setPessoa({ nome: '', email: '', papel: 'dono' }) }) }}>
          <Campo rotulo="Nome"><input className="campo" required maxLength={60} value={pessoa.nome} onChange={(e) => setPessoa({ ...pessoa, nome: e.target.value })} /></Campo><Campo rotulo="E-mail"><input className="campo" type="email" required value={pessoa.email} onChange={(e) => setPessoa({ ...pessoa, email: e.target.value })} /></Campo><Campo rotulo="Função"><select className="campo" value={pessoa.papel} onChange={(e) => setPessoa({ ...pessoa, papel: e.target.value as Papel })}><option value="dono">Dono</option><option value="atendente">Atendente</option></select></Campo><button className="botao-linha" disabled={indo}>Adicionar</button>
        </form>
      </Bloco>
      <Bloco titulo="Situação" descricao="Suspensa, a loja mostra um aviso de indisponível e o painel fica só para consulta. Nada é apagado.">
        <div className="flex flex-wrap gap-2">{loja.suspensa ? <button type="button" className="botao-cheio" disabled={indo} onClick={() => executar(() => suspender(loja.id, false), 'Loja reativada')}>Reativar loja</button> : <Confirmar pergunta="Tirar a loja do ar?" sim="Suspender" acao={() => executar(() => suspender(loja.id, true), 'Loja suspensa')}>Suspender loja</Confirmar>}
          {loja.demonstracao && <Confirmar pergunta="Apagar a demonstração com tudo dentro? Não dá para desfazer." sim="Apagar" acao={() => executar(() => excluirDemo(loja.id), '', () => router.replace('/admin'))}>Excluir demonstração</Confirmar>}</div>
      </Bloco>
    </div>
  )
}
