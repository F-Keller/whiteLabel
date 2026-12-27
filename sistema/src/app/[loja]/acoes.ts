'use server'
import { headers } from 'next/headers'
import { comLoja } from '@/lib/banco/conexao'
import { buscarCupom, criarPedido, type EntradaPedido, type RespostaPedido } from '@/lib/pedidos'
import { dentroDoLimite } from '@/lib/seguranca'
import { digitos, telefoneBr } from '@/lib/texto'
import type { Regra } from '@/lib/tipos'
import { acharLoja } from '@/lib/vitrine'
import { contaAtual } from '@/lib/sessao'

const quem = async () => { const h = await headers(); return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local' }

export async function conferirCupom(slug: string, codigo: string, telefone: string): Promise<{ erro: string } | { regra: Regra; usos: { total: number; cliente: number } }> {
  const loja = await acharLoja(String(slug))
  if (!loja) return { erro: 'Loja não encontrada.' }
  // Sem limite, daria para descobrir cupons por tentativa.
  if (!(await dentroDoLimite(`cupom:${loja.id}:${await quem()}`, 20, 10))) return { erro: 'Muitas tentativas. Espere alguns minutos.' }
  const c = await comLoja(loja.id, (t) => buscarCupom(t, String(codigo).slice(0, 30), telefoneBr(String(telefone))))
  return c ?? { erro: 'Cupom não encontrado. Confira se digitou certo.' }
}

export async function enviarPedido(slug: string, dados: EntradaPedido): Promise<RespostaPedido> {
  const loja = await acharLoja(String(slug))
  if (!loja) return { ok: false, erro: 'Loja não encontrada.' }
  const muitos = { ok: false as const, erro: 'Muitos pedidos em pouco tempo. Espere alguns minutos ou fale com a loja.' }
  if (!(await dentroDoLimite(`pedido:${loja.id}:${await quem()}`, 15, 60))) return muitos
  if (!(await dentroDoLimite(`pedido:${loja.id}:${digitos(String(dados?.telefone)).slice(-11)}`, 8, 60))) return muitos
  const conta = await contaAtual(loja.id, loja.slug)
  return criarPedido(loja.id, dados, conta?.id ?? null)
}
