import type { Metadata } from 'next'
import { sair } from '@/app/entrar/acoes'
import { Painel } from '@/components/painel/Central'
import { Icone } from '@/components/ui/Icone'
import { comLoja, comoSistema } from '@/lib/banco/conexao'
import { linkLoja } from '@/lib/links'
import { listarPedidos } from '@/lib/pedidos'
import { acessoDaLoja } from '@/lib/sessao'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'
const dia = (d: string | null) => (d ? d.split('-').reverse().join('/') : '')

export default async function LayoutPainel({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { loja, papel, suporte, usuario } = await acessoDaLoja((await params).slug)
  const [pedidos, [{ pausada }], [{ n }]] = await Promise.all([
    listarPedidos(loja.id, { abertos: true }), comLoja(loja.id, (t) => t.q<{ pausada: boolean }>('select pausada from app.lojas')),
    comoSistema((t) => t.q<{ n: number }>('select count(*)::int n from app.membros where usuario_id = $1', [usuario.id])),
  ])
  const aviso = (cor: string, texto: React.ReactNode) => <p className="mb-4 flex items-start gap-2 rounded-loja px-4 py-3" style={{ background: `var(--via-${cor})` }}><Icone nome="alerta" /><span>{texto}</span></p>
  return (
    <Painel loja={{ slug: loja.slug, nome: loja.nome, segmento: loja.segmento, fuso: loja.fuso, link: linkLoja(loja.slug), leitura: loja.situacao === 'suspensa' }} papel={papel} inicial={{ pedidos, pausada }} usuario={usuario.nome} sair={sair}
      trocar={usuario.admin ? { href: '/admin', nome: 'Voltar para as lojas' } : n > 1 ? { href: '/painel', nome: 'Trocar de loja' } : null}
      avisos={<>
        {suporte && aviso('azul', 'Você está vendo esta loja como suporte. O que mudar fica no histórico com o seu nome.')}
        {loja.situacao === 'suspensa' && aviso('rosa', <><strong>Loja suspensa.</strong> A vitrine está fora do ar e o painel permite só consulta. Nada foi apagado. Fale com o suporte para reativar.</>)}
        {loja.situacao === 'atrasada' && aviso('amarela', <><strong>Mensalidade vencida em {dia(loja.venceEm)}.</strong> Regularize com o suporte para a loja não sair do ar.</>)}
        {loja.situacao === 'teste' && aviso('azul', <>Período de teste até {dia(loja.venceEm)}.</>)}
      </>}>
      {children}
    </Painel>
  )
}
