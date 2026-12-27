import type { Metadata } from 'next'
import { Icone } from '@/components/ui/Icone'
import { Tematico } from '@/components/vitrine/Tematico'
import { reais } from '@/lib/dinheiro'
import { caminhoLoja } from '@/lib/links'
import { listarPedidos } from '@/lib/pedidos'
import { contaAtual } from '@/lib/sessao'
import { rotulo } from '@/lib/status'
import { linkWhatsapp } from '@/lib/whatsapp'
import { obterVitrine } from '../dados'
import { excluirConta, sair } from './acoes'
import { EntrarOuCriar, Excluir, Enderecos } from './Formularios'

export const metadata: Metadata = { title: 'Minha conta', robots: { index: false } }

export default async function PaginaConta({ params }: { params: Promise<{ loja: string }> }) {
  const { dados: { loja } } = await obterVitrine((await params).loja, '/conta')
  const conta = await contaAtual(loja.id, loja.slug)
  const pedidos = conta ? await listarPedidos(loja.id, { contaId: conta.id, limite: 30 }) : []
  return (
    <Tematico tema={loja.tema}>
      <main className="mx-auto max-w-xl px-4 pb-20 pt-6">
        <a href={caminhoLoja(loja.slug)} className="inline-flex min-h-11 items-center gap-2 font-semibold"><Icone nome="voltar" />{loja.nome}</a>
        {!conta ? (
          <><h1 className="mt-4 font-titulo text-4xl">Sua conta</h1><p className="mb-6 mt-2 text-tinta2">Guarde seus endereços e acompanhe seus pedidos. Para comprar, a conta é opcional.</p><EntrarOuCriar slug={loja.slug} ajuda={linkWhatsapp(loja.whatsapp, `Olá! Esqueci a senha da minha conta na ${loja.nome}.`)} /></>
        ) : (
          <div className="mt-4 space-y-10">
            <div className="flex items-end justify-between gap-4"><div><h1 className="font-titulo text-4xl">Olá, {conta.nome.split(' ')[0]}</h1><p className="text-tinta2">{conta.email}</p></div><form action={sair.bind(null, loja.slug)}><button className="botao-linha">Sair</button></form></div>
            <section><h2 className="mb-3 font-titulo text-2xl">Pedidos</h2>
              {pedidos.length ? <ul className="space-y-2">{pedidos.map((p) => <li key={p.id}><a href={caminhoLoja(loja.slug, `/pedido/${p.token}`)} className="flex items-center justify-between gap-4 rounded-loja bg-papel p-4"><span><strong>{p.codigo}</strong> em {new Date(p.criadoEm).toLocaleDateString('pt-BR', { timeZone: loja.fuso })}<span className="block text-sm text-tinta2">{rotulo(p.status, p.tipo, loja.segmento)}</span></span><span className="font-semibold tabular-nums">{reais(p.total)}</span></a></li>)}</ul> : <p className="text-tinta2">Os pedidos feitos com a conta aberta aparecem aqui.</p>}
            </section>
            <section><h2 className="mb-3 font-titulo text-2xl">Endereços</h2><Enderecos slug={loja.slug} inicial={conta.enderecos} /></section>
            <Excluir acao={excluirConta.bind(null, loja.slug)} />
          </div>
        )}
      </main>
    </Tematico>
  )
}
