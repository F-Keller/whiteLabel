import { NextRequest } from 'next/server'
import { afterEach, expect, it, vi } from 'vitest'
import { proxy } from '@/proxy'

const ir = (url: string) => proxy(new NextRequest(url, { headers: { host: new URL(url).host } }))
afterEach(() => vi.unstubAllEnvs())

it('sem domínio próprio, nada muda', () => {
  vi.stubEnv('NEXT_PUBLIC_DOMINIO_LOJAS', '')
  const r = ir('https://balcao.vercel.app/burger-do-ze')
  expect(r.headers.get('location')).toBeNull()
  expect(r.headers.get('x-middleware-rewrite')).toBeNull()
})
it('com domínio, cada loja tem o seu endereço e o link antigo leva até ele', () => {
  vi.stubEnv('NEXT_PUBLIC_DOMINIO_LOJAS', 'balcao.com.br')
  expect(ir('https://varal.balcao.com.br/').headers.get('x-middleware-rewrite')).toBe('https://varal.balcao.com.br/varal')
  expect(ir('https://varal.balcao.com.br/pedido/abc').headers.get('x-middleware-rewrite')).toBe('https://varal.balcao.com.br/varal/pedido/abc')
  expect(ir('https://balcao.com.br/varal/conta?x=1').headers.get('location')).toBe('https://varal.balcao.com.br/conta?x=1')
  expect(ir('https://varal.balcao.com.br/painel/varal').headers.get('location')).toBe('https://balcao.com.br/painel/varal')
  for (const u of ['https://balcao.com.br/', 'https://balcao.com.br/entrar', 'https://balcao.com.br/admin/planos']) expect(ir(u).headers.get('location')).toBeNull()
})
it('domínio parecido não é confundido com o da loja', () => {
  vi.stubEnv('NEXT_PUBLIC_DOMINIO_LOJAS', 'balcao.com.br')
  expect(ir('https://varal.balcao.com.br.exemplo.com/').headers.get('x-middleware-rewrite')).toBeNull()
})
