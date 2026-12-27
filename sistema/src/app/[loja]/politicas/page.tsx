import type { Metadata } from 'next'
import { Icone } from '@/components/ui/Icone'
import { Tematico } from '@/components/vitrine/Tematico'
import { caminhoLoja } from '@/lib/links'
import { POLITICA_PRIVACIDADE, POLITICA_TROCAS } from '@/lib/modelos'
import { mostrarTelefone } from '@/lib/texto'
import { obterVitrine } from '../dados'

export const metadata: Metadata = { title: 'Trocas e privacidade' }

export default async function Politicas({ params }: { params: Promise<{ loja: string }> }) {
  const { dados: { loja }, politicas } = await obterVitrine((await params).loja, '/politicas')
  const bloco = (t: string, texto: string) => <section className="space-y-3"><h2 className="font-titulo text-2xl">{t}</h2>{texto.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</section>
  return (
    <Tematico tema={loja.tema}>
      <main className="mx-auto max-w-[68ch] space-y-10 px-5 pb-20 pt-6 leading-relaxed">
        <div><a href={caminhoLoja(loja.slug)} className="inline-flex min-h-11 items-center gap-2 font-semibold"><Icone nome="voltar" />{loja.nome}</a><h1 className="mt-4 font-titulo text-4xl">Trocas e privacidade</h1></div>
        {bloco('Trocas, devoluções e arrependimento', politicas.trocas || POLITICA_TROCAS)}
        {bloco('Seus dados', politicas.privacidade || POLITICA_PRIVACIDADE)}
        <section className="space-y-1"><h2 className="font-titulo text-2xl">Quem é a loja</h2><p>{loja.empresa.razao || loja.nome}</p>{loja.empresa.cnpj && <p>CNPJ {loja.empresa.cnpj}</p>}<p>{[loja.empresa.endereco, loja.empresa.cidade, loja.empresa.uf].filter(Boolean).join(', ')}</p>{loja.whatsapp && <p>WhatsApp {mostrarTelefone(loja.whatsapp)}</p>}{loja.email && <p>{loja.email}</p>}</section>
      </main>
    </Tematico>
  )
}
