'use client'
import Link from 'next/link'
import { reais } from '@/lib/dinheiro'
import type { Relatorio, Resumo } from '@/lib/relatorio'
import { NOME_METODO } from '@/lib/tipos'
import { Bloco, Pagina } from './campos'
import { Colunas } from './Colunas'

const curto = (d: string) => d.slice(5).split('-').reverse().join('/')
const porExtenso = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const eixoReais = (c: number) => { const v = c / 100; return v >= 10_000 ? `R$ ${(v / 1000).toLocaleString('pt-BR')} mil` : `R$ ${v.toLocaleString('pt-BR')}` }
const n = (v: number, um: string, muitos: string) => `${v.toLocaleString('pt-BR')} ${v === 1 ? um : muitos}`

export function Relatorios({ r, antes: anterior, de, ate, presets, ficticio, slug }: { r: Relatorio; antes: Resumo | null; de: string; ate: string; presets: { nome: string; de: string; ate: string }[]; ficticio: boolean; slug: string }) {
  const { vendas, pedidos, perdidos } = r.resumo
  const antes = anterior ?? { vendas: 0, pedidos: 0, perdidos: 0 }
  const media = (x: Resumo) => (x.pedidos ? x.vendas / x.pedidos : 0)
  // Períodos longos viram semanas: noventa colunas não se leem no celular.
  const semanal = r.dias.length > 45
  const dias = semanal ? Array.from({ length: Math.ceil(r.dias.length / 7) }, (_, i) => r.dias.slice(i * 7, i * 7 + 7)).map((s) => ({ rotulo: curto(s[0].dia), detalhe: `${curto(s[0].dia)} a ${curto(s.at(-1)!.dia)}`, valor: s.reduce((a, d) => a + d.total, 0), extra: n(s.reduce((a, d) => a + d.pedidos, 0), 'pedido', 'pedidos') }))
    : r.dias.map((d) => ({ rotulo: curto(d.dia), detalhe: porExtenso(d.dia), valor: d.total, extra: n(d.pedidos, 'pedido', 'pedidos') }))
  // Madrugada entra depois da noite, que é como o movimento de uma lancheria acontece.
  const ordem = r.horas.map((h) => (h.hora < 5 ? h.hora + 24 : h.hora))
  const horas = ordem.length ? Array.from({ length: Math.max(...ordem) - Math.min(...ordem) + 1 }, (_, i) => Math.min(...ordem) + i).map((h) => ({ rotulo: `${h % 24}h`, detalhe: `das ${h % 24}h às ${(h + 1) % 24}h`, valor: r.horas.find((x) => x.hora === h % 24)?.pedidos ?? 0 })) : []
  const maior = r.produtos[0]?.quantidade ?? 1
  const quadro = (nome: string, valor: string, atual: number, passado: number, subirEBom = true) => {
    const v = passado ? Math.round(((atual - passado) / passado) * 100) : null
    return <div><dt className="text-tinta2">{nome}</dt><dd className="whitespace-nowrap text-xl font-bold sm:text-2xl">{valor}</dd><dd className="text-sm">{v == null ? anterior && <span className="text-tinta2">Nenhum antes</span> : v === 0 ? 'Igual ao anterior' : <span className={v > 0 === subirEBom ? 'text-[#116434]' : 'text-[#a3241b]'}>{v > 0 ? 'Subiu' : 'Caiu'} {Math.abs(v)}%</span>}</dd></div>
  }
  return (
    <Pagina larga titulo="Relatórios" descricao="Contam os pedidos aceitos pela loja, no dia em que foram feitos. A variação compara com o período anterior do mesmo tamanho." acoes={<a className="botao-linha" href={`/api/painel/${slug}/relatorio?de=${de}&ate=${ate}`} download>Baixar planilha</a>}>
      {ficticio && <p className="mb-4 rounded-loja bg-[var(--via-amarela)] px-4 py-3">Loja de demonstração: os pedidos antigos são fictícios.</p>}
      <form className="mb-5 flex flex-wrap items-center gap-2" action="">
        <div className="flex rounded-loja bg-papel p-1">{presets.map((p) => <Link key={p.nome} href={`?de=${p.de}&ate=${p.ate}`} scroll={false} aria-current={p.de === de && p.ate === ate ? 'true' : undefined} className={`grid min-h-11 place-items-center rounded-[7px] px-3 font-semibold ${p.de === de && p.ate === ate ? 'bg-suave text-destaque' : 'text-tinta2'}`}>{p.nome}</Link>)}</div>
        <span className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 sm:flex sm:w-auto"><input type="date" name="de" defaultValue={de} max={ate} className="campo min-w-0 sm:w-auto" aria-label="De" />a<input type="date" name="ate" defaultValue={ate} className="campo min-w-0 sm:w-auto" aria-label="Até" /><button className="botao-linha col-span-3">Ver período</button></span>
      </form>
      <section className="mb-4 grid gap-6 rounded-loja bg-papel p-5 sm:grid-cols-[1.4fr_2fr] sm:items-end">
        <dl>{(() => { const v = antes.vendas ? Math.round(((vendas - antes.vendas) / antes.vendas) * 100) : null; return <><dt className="text-tinta2">Vendas</dt><dd className="text-5xl font-bold tracking-tight">{reais(vendas)}</dd><dd className="mt-1">{v == null ? <span className="text-tinta2">{anterior ? 'Nenhuma venda no período anterior' : 'Ainda não há um período anterior completo para comparar'}</span> : v === 0 ? 'Igual ao período anterior' : <span className={v > 0 ? 'text-[#116434]' : 'text-[#a3241b]'}>{v > 0 ? 'Subiu' : 'Caiu'} {Math.abs(v)}%, antes {reais(antes.vendas)}</span>}</dd></> })()}</dl>
        <dl className="grid grid-cols-[auto_auto_auto] justify-between gap-4 sm:grid-cols-3">{quadro('Pedidos', pedidos.toLocaleString('pt-BR'), pedidos, antes.pedidos)}{quadro('Valor médio', reais(Math.round(media(r.resumo))), media(r.resumo), media(antes))}{quadro('Não atendidos', String(perdidos), perdidos, antes.perdidos, false)}</dl>
      </section>
      {!pedidos ? <p className="rounded-loja border-2 border-dashed border-linha p-6 text-tinta2">Nenhuma venda neste período. Escolha outro ou divulgue o link da loja.</p> : <>
        {r.dias.length > 1 && <Bloco titulo={semanal ? 'Vendas por semana' : 'Vendas por dia'}><div className="pt-6"><Colunas nome={semanal ? 'Vendas por semana' : 'Vendas por dia'} dados={dias} formatar={reais} eixo={eixoReais} /></div>
          <details><summary className="min-h-9 content-center font-semibold text-destaque">Ver tabela</summary><div className="mt-2 max-h-72 overflow-y-auto"><table className="w-full text-left"><thead className="text-sm text-tinta2"><tr><th className="py-1 font-normal">{semanal ? 'Semana' : 'Dia'}</th><th className="py-1 text-right font-normal">Pedidos</th><th className="py-1 text-right font-normal">Vendas</th></tr></thead><tbody className="divide-y divide-linha">{dias.map((d) => <tr key={d.detalhe}><td className="py-1.5">{d.detalhe}</td><td className="py-1.5 text-right">{parseInt(d.extra.replace(/\D/g, ''))}</td><td className="py-1.5 text-right">{reais(d.valor)}</td></tr>)}</tbody></table></div></details></Bloco>}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Bloco titulo="Mais vendidos"><ol className="space-y-3">{r.produtos.map((p) => <li key={p.nome}><div className="flex justify-between gap-4"><span>{p.nome}</span><span className="text-tinta2">{reais(p.total)}</span></div><div className="mt-1 flex items-center gap-2"><span className="h-3 rounded-r-[4px] bg-primaria" style={{ width: `calc((100% - 3rem) * ${p.quantidade / maior})` }} /><strong>{p.quantidade}</strong></div></li>)}</ol></Bloco>
          <div>
            <Bloco titulo="Pedidos por horário"><div className="pt-6"><Colunas nome="Pedidos por horário" dados={horas} formatar={(v) => n(v, 'pedido', 'pedidos')} eixo={(v) => String(v)} inteiro /></div>
              <details><summary className="min-h-9 content-center font-semibold text-destaque">Ver tabela</summary><table className="mt-2 w-full text-left"><tbody className="divide-y divide-linha">{horas.map((h) => <tr key={h.rotulo}><td className="py-1.5">{h.detalhe}</td><td className="py-1.5 text-right">{h.valor}</td></tr>)}</tbody></table></details></Bloco>
            <Bloco titulo="Formas de pagamento"><table className="w-full text-left"><tbody className="divide-y divide-linha">{r.pagamentos.map((p) => <tr key={p.metodo}><th scope="row" className="py-2 font-semibold">{NOME_METODO[p.metodo]}</th><td className="py-2 text-right text-tinta2">{n(p.pedidos, 'pedido', 'pedidos')}</td><td className="py-2 text-right">{reais(p.total)}</td></tr>)}</tbody></table></Bloco>
            {r.cupons.length > 0 && <Bloco titulo="Cupons"><table className="w-full text-left"><thead className="text-sm text-tinta2"><tr><th className="font-normal">Código</th><th className="text-right font-normal">Usos</th><th className="text-right font-normal">Desconto dado</th><th className="text-right font-normal">Vendas</th></tr></thead><tbody className="divide-y divide-linha">{r.cupons.map((c) => <tr key={c.codigo}><th scope="row" className="py-2 font-semibold">{c.codigo}</th><td className="py-2 text-right">{c.usos}</td><td className="py-2 text-right">{reais(c.desconto)}</td><td className="py-2 text-right">{reais(c.total)}</td></tr>)}</tbody></table></Bloco>}
          </div>
        </div>
      </>}
    </Pagina>
  )
}
