import { unstable_rethrow } from 'next/navigation'
import { registrarErro } from './erros'

/** Erro com texto feito para a pessoa ler. Os demais viram uma mensagem genérica. */
export class Aviso extends Error {}
export type Resposta<T = undefined> = { ok: true; dados: T } | { ok: false; erro: string }

export async function responder<T>(fn: () => Promise<T>): Promise<Resposta<T>> {
  try {
    return { ok: true, dados: await fn() }
  } catch (e) {
    unstable_rethrow(e)
    if (e instanceof Aviso) return { ok: false, erro: e.message }
    await registrarErro('ação', e)
    return { ok: false, erro: 'Não foi possível salvar. Tente de novo.' }
  }
}
