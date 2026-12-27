'use client'
import { useState } from 'react'
import { salvarFuncionamento, salvarPagamento } from '@/app/painel/[slug]/acoes'
import { Icone } from '@/components/ui/Icone'
import { DIAS } from '@/lib/horario'
import { type Horario, type Metodo, NOME_METODO, type Pagamentos, type Pix } from '@/lib/tipos'
import { Aviso, Bloco, Campo, Inteiro, Interruptor, useAcao } from './campos'

const ORDEM = [1, 2, 3, 4, 5, 6, 0]
type F = { horarios: Horario[]; aceitaForaHorario: boolean; expiraHoras: number | null; entregaAtiva: boolean; retiradaAtiva: boolean }
export function FormFuncionamento({ slug, inicial }: { slug: string; inicial: F }) {
  const [f, setF] = useState(inicial)
  const { indo, recado, executar } = useAcao()
  const m = (x: Partial<F>) => setF((a) => ({ ...a, ...x }))
  const doDia = (d: number) => f.horarios.filter((h) => h.dia === d).sort((a, b) => a.abre.localeCompare(b.abre))
  const trocar = (h: Horario, x: Partial<Horario> | null) => m({ horarios: x ? f.horarios.map((y) => (y === h ? { ...y, ...x } : y)) : f.horarios.filter((y) => y !== h) })
  return (
    <form onSubmit={(e) => { e.preventDefault(); executar(() => salvarFuncionamento(slug, f), 'Horários salvos') }}>
      <Bloco titulo="Horários" descricao="Para fechar depois da meia-noite, coloque a hora normalmente: 18:00 às 02:00.">
        <ul className="divide-y divide-linha">
          {ORDEM.map((d) => (
            <li key={d} className="grid gap-2 py-3 sm:grid-cols-[6rem_1fr]">
              <strong className="pt-2 capitalize">{DIAS[d]}</strong>
              <div className="space-y-2">
                {doDia(d).map((h, i) => <div key={i} className="flex items-center gap-2"><input type="time" required className="campo w-auto" aria-label={`${DIAS[d]}, abre`} value={h.abre} onChange={(e) => trocar(h, { abre: e.target.value })} />às<input type="time" required className="campo w-auto" aria-label={`${DIAS[d]}, fecha`} value={h.fecha} onChange={(e) => trocar(h, { fecha: e.target.value })} /><button type="button" className="grid size-11 place-items-center" aria-label={`Remover horário de ${DIAS[d]}`} onClick={() => trocar(h, null)}><Icone nome="lixo" /></button></div>)}
                <div className="flex flex-wrap items-center gap-x-4">{!doDia(d).length && <span className="text-tinta2">Fechado</span>}
                  <button type="button" className="min-h-9 font-semibold text-destaque" onClick={() => m({ horarios: [...f.horarios, { dia: d, ...(doDia(d).length ? { abre: '18:00', fecha: '22:00' } : { abre: '09:00', fecha: '18:00' }) }] })}>Adicionar horário</button>
                  {d === 1 && doDia(1).length > 0 && <button type="button" className="min-h-9 font-semibold text-destaque" onClick={() => m({ horarios: ORDEM.flatMap((x) => doDia(1).map((h) => ({ ...h, dia: x }))) })}>Copiar para todos os dias</button>}</div>
              </div>
            </li>
          ))}
        </ul>
        <Interruptor rotulo="Aceitar pedidos com a loja fechada" detalhe="Útil para roupas. O pedido fica esperando a loja abrir." ligado={f.aceitaForaHorario} aoMudar={(aceitaForaHorario) => m({ aceitaForaHorario })} />
        <Campo rotulo="Pedido sem resposta expira em quantas horas" ajuda="Ao expirar, o estoque volta e o cliente é avisado na página do pedido." className="max-w-72"><Inteiro required valor={f.expiraHoras} aoMudar={(expiraHoras) => m({ expiraHoras })} /></Campo>
      </Bloco>
      <Bloco titulo="Como o cliente recebe">
        <Interruptor rotulo="Entrega" ligado={f.entregaAtiva} aoMudar={(entregaAtiva) => m({ entregaAtiva })} />
        <Interruptor rotulo="Retirada na loja" ligado={f.retiradaAtiva} aoMudar={(retiradaAtiva) => m({ retiradaAtiva })} />
        <div className="flex flex-wrap items-center gap-3"><button className="botao-cheio" disabled={indo}>Salvar horários e recebimento</button><Aviso recado={recado} /></div>
      </Bloco>
    </form>
  )
}

export function FormPagamento({ slug, inicial }: { slug: string; inicial: { pagamentos: Pagamentos; pix: Pix } }) {
  const [pag, setPag] = useState(inicial.pagamentos)
  const [pix, setPix] = useState(inicial.pix)
  const { indo, recado, executar } = useAcao()
  const muda = (onde: 'entrega' | 'retirada', x: Metodo, v: boolean) => setPag({ ...pag, [onde]: { ...pag[onde], [x]: v } })
  return (
    <form onSubmit={(e) => { e.preventDefault(); executar(() => salvarPagamento(slug, { pagamentos: pag, pix }), 'Pagamento salvo') }}>
      <Bloco titulo="Formas de pagamento" descricao="O pagamento é feito direto com você: na entrega, na loja ou por Pix na sua conta. O sistema só registra a escolha.">
        <table className="w-full"><thead><tr className="text-left text-sm text-tinta2"><th className="pb-2 font-normal">Forma</th><th className="w-24 pb-2 font-normal">Entrega</th><th className="w-24 pb-2 font-normal">Retirada</th></tr></thead>
          <tbody className="divide-y divide-linha">{(Object.keys(NOME_METODO) as Metodo[]).map((x) => <tr key={x}><th scope="row" className="py-1.5 text-left font-semibold">{NOME_METODO[x]}{x === 'pix' && !pix.ativo && <span className="block text-sm font-normal text-tinta2">Ative o Pix abaixo</span>}</th>{(['entrega', 'retirada'] as const).map((o) => <td key={o}><Interruptor soIcone rotulo={`${NOME_METODO[x]} na ${o}`} disabled={x === 'pix' && !pix.ativo} ligado={pag[o][x] && (x !== 'pix' || pix.ativo)} aoMudar={(v) => muda(o, x, v)} /></td>)}</tr>)}</tbody></table>
        <p className="text-sm text-tinta2">Parcelamento e condições por valor ficam em Promoções e cupons.</p>
      </Bloco>
      <Bloco titulo="Pix" descricao="O cliente vê um QR Code com o valor certo e paga direto para você. Confira no banco e marque o pedido como pago.">
        <Interruptor rotulo="Receber por Pix" ligado={pix.ativo} aoMudar={(ativo) => { setPix({ ...pix, ativo }); if (ativo) setPag({ entrega: { ...pag.entrega, pix: true }, retirada: { ...pag.retirada, pix: true } }) }} />
        <Campo rotulo="Chave Pix" ajuda="Prefira uma chave aleatória: a chave aparece para o cliente, e assim você não expõe CPF, telefone ou e-mail."><input className="campo" maxLength={80} value={pix.chave} onChange={(e) => setPix({ ...pix, chave: e.target.value })} autoComplete="off" /></Campo>
        <div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Nome de quem recebe"><input className="campo" maxLength={60} value={pix.nome} onChange={(e) => setPix({ ...pix, nome: e.target.value })} /></Campo><Campo rotulo="Cidade"><input className="campo" maxLength={40} value={pix.cidade} onChange={(e) => setPix({ ...pix, cidade: e.target.value })} /></Campo></div>
        <div className="flex flex-wrap items-center gap-3"><button className="botao-cheio" disabled={indo}>Salvar pagamento</button><Aviso recado={recado} /></div>
      </Bloco>
    </form>
  )
}
