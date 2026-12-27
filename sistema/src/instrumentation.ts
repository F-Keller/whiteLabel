import type { Instrumentation } from 'next'

export const onRequestError: Instrumentation.onRequestError = async (erro, req) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { registrarErro } = await import('@/lib/erros')
  await registrarErro(req.path, erro)
}
