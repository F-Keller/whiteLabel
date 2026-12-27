import type { Metadata } from 'next'
import Link from 'next/link'
import { Amostra } from '@/components/inicio/Amostra'
import { Jornada } from '@/components/inicio/Jornada'
import { IconeWhatsapp } from '@/components/ui/Icone'
import { situacaoDaLoja } from '@/lib/assinatura'
import { comoSistema } from '@/lib/banco/conexao'
import { NOME_SISTEMA, linkLoja } from '@/lib/links'
import { MODELOS } from '@/lib/modelos'
import type { Segmento } from '@/lib/tipos'
import { telefoneBr } from '@/lib/texto'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: `${NOME_SISTEMA}: sua loja em um link`, description: 'Cardápio ou catálogo com a cara da sua loja. O cliente monta o pedido e ele chega pronto no seu WhatsApp.' }

const CONTROLES = [
  ['A cara da loja', 'Logo, capa, cores, letras e formato do cardápio, com prévia ao vivo.'],
  ['Promoções e cupons', 'Preço promocional por dia e horário, desconto por valor, cupom com limite de uso e entrega grátis.'],
  ['Condições de pagamento', 'Cartão ou parcelamento liberados só acima do valor que você decidir.'],
  ['Entrega do seu jeito', 'Taxas por bairro, CEP, cidade ou estado, retirada na loja e pedido mínimo.'],
  ['Pix na sua conta', 'O cliente paga na entrega, na loja ou por Pix. O dinheiro vai direto para você, sem passar pelo sistema.'],
  ['Relatórios', 'Quanto vendeu, o que mais sai, os horários de pico e quais cupons funcionam.'],
]

export default async function Inicio() {
  const demos = (await comoSistema((t) => t.q<{ slug: string; nome: string; segmento: Segmento; cor: string; suspensa: boolean }>(`select slug, nome, segmento, tema->>'primaria' cor, suspensa from app.lojas where demonstracao order by segmento <> 'lancheria', criado_em limit 3`)))
    .filter((l) => situacaoDaLoja({ ...l, demonstracao: true, testeAte: null, venceEm: null, tolerancia: 0 }, '') !== 'suspensa')
  const fone = telefoneBr(process.env.NEXT_PUBLIC_WHATSAPP_VENDAS ?? '')
  const vendas = fone ? `https://wa.me/55${fone}?text=${encodeURIComponent('Olá! Quero uma loja no meu nome.')}` : undefined
  const exemplo = demos[0] && linkLoja(demos[0].slug)
  const grande = 'inline-flex min-h-14 items-center justify-center gap-2 rounded-loja px-7 py-3 text-lg font-bold transition-transform duration-150 active:scale-[.97]'
  const titulo = 'text-4xl font-extrabold leading-[1.02] tracking-[-0.035em] lg:text-[4rem]'
  return (
    <div className="sistema bg-fundo font-texto text-tinta">
      <main>
        <Jornada nome={NOME_SISTEMA} vendas={vendas} exemplo={exemplo} />
        <section className="bg-[#1f3fbf] px-5 py-20 text-white lg:py-32"><div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start"><h2 className={titulo}>Você muda tudo pelo celular</h2><p className="mt-4 max-w-[38ch] text-lg font-medium lg:text-xl">Mexeu no painel, mudou na loja. Preço, foto, horário e regra de desconto, sem chamar ninguém.</p></div>
          <dl className="comanda bg-white px-5 pb-8 pt-3 text-tinta [--dente:12px] sm:px-9 lg:rotate-[1.4deg]">{CONTROLES.map(([t, d], i) => <div key={t} className="grid grid-cols-[0.75rem_1fr] gap-x-4 border-b-2 border-dashed border-linha py-5 last:border-0 sm:gap-x-6"><i aria-hidden className="row-span-2 rounded-full" style={{ background: ['#ffd23f', '#ff8fab', '#ff8a4c', '#5fc4e6', '#49c67f', '#8fb0ff'][i] }} /><dt className="text-xl font-extrabold tracking-tight sm:text-2xl">{t}</dt><dd className="mt-1 max-w-[52ch] text-tinta2 sm:text-lg">{d}</dd></div>)}</dl>
        </div></section>
        {demos.length > 0 && <section className="bg-[#ffd23f] px-5 py-20 lg:py-28"><div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div><h2 className={`max-w-[12ch] ${titulo}`}>Agora mexa você em uma loja de verdade</h2><p className="mt-4 max-w-[40ch] text-lg font-medium lg:text-xl">Este celular não é animação. Troque a marca, abra um produto e monte um pedido.</p>
            {exemplo && <a className={`${grande} mt-8 bg-tinta text-white`} href={exemplo}>Abrir em tela cheia</a>}</div>
          <Amostra lojas={demos.map((d) => ({ slug: d.slug, nome: d.nome, tipo: MODELOS[d.segmento].nome, cor: d.cor }))} />
        </div></section>}
      </main>
      <footer className="[&_:focus-visible]:outline-white bg-tinta px-5 pb-8 pt-16 text-white lg:pt-24"><div className="mx-auto max-w-6xl">
        <p className={`max-w-[16ch] ${titulo}`}>O próximo pedido pode chegar assim</p>
        <div className="mt-8 flex flex-wrap gap-3">{vendas && <a className={`${grande} bg-[#ffd23f] text-tinta`} href={vendas}><IconeWhatsapp />Quero a minha loja</a>}{exemplo && <a className={`${grande} ${vendas ? 'border-2 border-white' : 'bg-[#ffd23f] text-tinta'}`} href={exemplo}>Abrir a loja de exemplo</a>}</div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-white/25 pt-6"><strong className="text-xl tracking-tight">{NOME_SISTEMA}</strong><Link href="/entrar" className="inline-flex min-h-11 items-center underline">Entrar no painel da loja</Link></div></div></footer>
    </div>
  )
}
