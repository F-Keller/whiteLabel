import type { Metadata } from 'next'
import Link from 'next/link'
import { Amostra } from '@/components/inicio/Amostra'
import { IconeWhatsapp } from '@/components/ui/Icone'
import { situacaoDaLoja } from '@/lib/assinatura'
import { comoSistema } from '@/lib/banco/conexao'
import { NOME_SISTEMA, linkLoja } from '@/lib/links'
import { MODELOS } from '@/lib/modelos'
import type { Segmento } from '@/lib/tipos'
import { telefoneBr } from '@/lib/texto'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: `${NOME_SISTEMA}: sua loja em um link`, description: 'Cardápio ou catálogo com a cara da sua loja. O cliente monta o pedido e ele chega pronto no seu WhatsApp.' }

const PASSOS = [
  ['O cliente abre o link', 'Direto da bio do Instagram, do status ou do QR code na mesa. Não precisa instalar nada.'],
  ['Monta o pedido', 'Escolhe tamanho e adicionais, usa cupom, informa o endereço e vê a taxa de entrega na hora.'],
  ['Envia pelo WhatsApp', 'Um botão abre a conversa com a loja, com o pedido, o código, o endereço e o pagamento já escritos.'],
  ['Acompanha o preparo', 'A loja e o entregador tocam em um botão, e o cliente vê: em preparo, saiu para entrega, entregue.'],
]
const CONTROLES = [
  ['A cara da loja', 'Logo, capa, cores, letras e formato do cardápio, com prévia ao vivo.'],
  ['Promoções e cupons', 'Preço promocional por dia e horário, desconto por valor, cupom com limite de uso e entrega grátis.'],
  ['Condições de pagamento', 'Cartão ou parcelamento liberados só acima do valor que você decidir.'],
  ['Entrega do seu jeito', 'Taxas por bairro, CEP, cidade ou estado, retirada na loja e pedido mínimo.'],
  ['Pix na sua conta', 'O cliente paga na entrega, na loja ou por Pix. O dinheiro vai direto para você, sem passar pelo sistema.'],
  ['Relatórios', 'Quanto vendeu, o que mais sai, os horários de pico e quais cupons funcionam.'],
]

export default async function Inicio() {
  const demos = (await comoSistema((t) => t.q<{ slug: string; nome: string; segmento: Segmento; cor: string; suspensa: boolean }>(`select slug, nome, segmento, tema->>'primaria' cor, suspensa from app.lojas where demonstracao order by criado_em limit 3`)))
    .filter((l) => situacaoDaLoja({ ...l, demonstracao: true, testeAte: null, venceEm: null, tolerancia: 0 }, '') !== 'suspensa')
  const fone = telefoneBr(process.env.NEXT_PUBLIC_WHATSAPP_VENDAS ?? '')
  return (
    <div className="sistema min-h-dvh bg-fundo font-texto text-tinta">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><strong className="text-2xl tracking-tight">{NOME_SISTEMA}</strong><Link href="/entrar" className="botao-linha">Entrar</Link></header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 lg:grid-cols-[1.15fr_1fr] lg:pt-10">
          <div>
            <h1 className="max-w-[13ch] text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">Sua loja em um link, o pedido no seu WhatsApp</h1>
            <p className="mt-6 max-w-[46ch] text-xl text-tinta2">Para lancherias, restaurantes e lojas de roupa. O cliente monta o pedido no celular e ele chega para você pronto para preparar.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {fone && <a className="botao-cheio min-h-14 px-6 text-lg" href={`https://wa.me/55${fone}?text=${encodeURIComponent('Olá! Quero uma loja no meu nome.')}`}><IconeWhatsapp />Quero a minha loja</a>}
              {demos[0] && <a className={`${fone ? 'botao-linha' : 'botao-cheio'} min-h-14 px-6 text-lg`} href={linkLoja(demos[0].slug)}>Abrir a loja de exemplo</a>}
            </div>
          </div>
          {demos.length > 0 && <Amostra lojas={demos.map((d) => ({ slug: d.slug, nome: d.nome, tipo: MODELOS[d.segmento].nome, cor: d.cor }))} />}
        </section>
        <section className="bg-papel"><div className="mx-auto max-w-6xl px-5 py-16"><h2 className="text-3xl tracking-tight sm:text-4xl">Do link ao balcão</h2>
          <ol className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{PASSOS.map(([t, d], i) => <li key={t}><span aria-hidden className="grid size-10 place-items-center rounded-loja text-lg font-bold" style={{ background: `var(--via-${['azul', 'amarela', 'verde', 'rosa'][i]})` }}>{i + 1}</span><h3 className="mt-3 text-xl font-bold">{t}</h3><p className="mt-1 text-tinta2">{d}</p></li>)}</ol></div></section>
        <section className="mx-auto max-w-6xl px-5 py-16"><h2 className="text-3xl tracking-tight sm:text-4xl">Você muda tudo pelo celular</h2>
          <dl className="mt-8 grid gap-x-12 sm:grid-cols-2">{CONTROLES.map(([t, d]) => <div key={t} className="border-t-2 border-dashed border-linha py-5"><dt className="text-xl font-bold">{t}</dt><dd className="mt-1 max-w-[52ch] text-tinta2">{d}</dd></div>)}</dl></section>
      </main>
      <footer className="border-t border-linha"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-tinta2"><span>{NOME_SISTEMA}</span><Link href="/entrar" className="inline-flex min-h-11 items-center underline">Entrar no painel da loja</Link></div></footer>
    </div>
  )
}
