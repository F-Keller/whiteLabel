import { type NextRequest, NextResponse } from 'next/server'
import { RESERVADOS, slugValido } from '@/lib/texto'

/** Só age quando há domínio próprio: loja.dominio.com.br mostra a loja, e o link antigo leva até lá. */
export function proxy(req: NextRequest) {
  const dominio = process.env.NEXT_PUBLIC_DOMINIO_LOJAS
  if (!dominio) return NextResponse.next()
  const host = (req.headers.get('host') ?? '').split(':')[0].toLowerCase()
  const { pathname, search } = req.nextUrl
  const [, primeiro, ...resto] = pathname.split('/')
  const sub = host.endsWith(`.${dominio}`) ? host.slice(0, -dominio.length - 1) : ''
  if (sub && slugValido(sub)) {
    if (RESERVADOS.has(primeiro) && !['conta', 'pedido', 'politicas'].includes(primeiro)) return NextResponse.redirect(`https://${dominio}${pathname}${search}`)
    const url = req.nextUrl.clone()
    url.pathname = `/${sub}${pathname === '/' ? '' : pathname}`
    return NextResponse.rewrite(url)
  }
  if (slugValido(primeiro ?? '')) return NextResponse.redirect(`https://${primeiro}.${dominio}/${resto.join('/')}${search}`, 308)
  return NextResponse.next()
}
export const config = { matcher: ['/((?!_next/|api/|img/|.*\\.[a-z0-9]+$).*)'] }
