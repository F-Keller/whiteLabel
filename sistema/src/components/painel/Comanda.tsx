'use client'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { reais } from '@/lib/dinheiro'
import type { Pedido } from '@/lib/pedidos'
import { mostrarTelefone } from '@/lib/texto'
import { enderecoTexto, pagamentoTexto } from '@/lib/whatsapp'

/** Comanda para impressora térmica. Vai direto no corpo da página para o resto poder sumir na impressão. */
export function Comanda({ p, loja, fuso, largura, aoTerminar }: { p: Pedido; loja: string; fuso: string; largura: 58 | 80; aoTerminar: () => void }) {
  useEffect(() => {
    addEventListener('afterprint', aoTerminar)
    const t = setTimeout(() => print(), 60)
    return () => { clearTimeout(t); removeEventListener('afterprint', aoTerminar) }
  }, [aoTerminar])
  const linha = <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />
  const par = (a: string, b: string, forte = false) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: forte ? 700 : 400 }}><span>{a}</span><span style={{ whiteSpace: 'nowrap' }}>{b}</span></div>
  return createPortal(
    <div className="imprimir" style={{ width: `${largura}mm` }}>
      <div style={{ textAlign: 'center' }}><div style={{ fontWeight: 700 }}>{loja}</div><div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.2 }}>{p.codigo}</div><div>{new Date(p.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: fuso })}</div><div style={{ fontWeight: 700, fontSize: 15 }}>{{ entrega: 'ENTREGA', retirada: 'RETIRADA', envio: 'ENVIO' }[p.tipo]}</div></div>
      {linha}
      {p.itens.map((i) => (
        <div key={i.id} style={{ marginBottom: 5 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{par(`${i.quantidade}x ${i.nome}${i.variacao ? ` (${i.variacao})` : ''}`, reais(i.total), true)}</div>
          {i.adicionais.map((a, n) => <div key={n}>&nbsp;+ {a.quantidade > 1 ? `${a.quantidade}x ` : ''}{a.nome}</div>)}
          {i.observacao && <div style={{ fontWeight: 700 }}>&nbsp;OBS: {i.observacao}</div>}
        </div>
      ))}
      {p.observacao && <div style={{ fontWeight: 700 }}>RECADO: {p.observacao}</div>}
      {linha}
      {p.descontos.map((d) => <div key={d.nome}>{par(d.nome, `-${reais(d.valor)}`)}</div>)}
      {p.tipo !== 'retirada' && par(p.tipo === 'envio' ? 'Envio' : 'Entrega', p.entrega == null ? 'a combinar' : reais(p.entrega))}
      <div style={{ fontSize: 16 }}>{par('TOTAL', reais(p.total), true)}</div>
      <div>{pagamentoTexto(p)}</div>
      {p.trocoPara ? <div style={{ fontWeight: 700 }}>Levar {reais(p.trocoPara - p.total)} de troco</div> : null}
      <div style={{ fontWeight: 700 }}>{p.pagoEm ? 'JÁ PAGO' : 'RECEBER DO CLIENTE'}</div>
      {linha}
      <div style={{ fontWeight: 700 }}>{p.clienteNome}</div><div>{mostrarTelefone(p.clienteTelefone)}</div>
      {p.endereco && <><div>{enderecoTexto(p.endereco)}</div>{p.endereco.referencia && <div>Ref.: {p.endereco.referencia}</div>}</>}
    </div>, document.body)
}
