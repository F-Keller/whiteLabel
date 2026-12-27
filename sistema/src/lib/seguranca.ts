import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { comoSistema, type Tx } from './banco/conexao'

const derivar = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((ok, erro) => scrypt(senha.normalize('NFKC'), sal, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? erro(e) : ok(k))))

export async function criarHash(senha: string) {
  const sal = randomBytes(16)
  return `${sal.toString('base64url')}.${(await derivar(senha, sal)).toString('base64url')}`
}
const FALSO = `${'A'.repeat(22)}.${'A'.repeat(86)}`
/** Sempre faz a conta, mesmo sem usuário, para o tempo de resposta não revelar quais e-mails existem. */
export async function conferirSenha(senha: string, hash: string | null | undefined) {
  const [sal, chave] = (hash ?? FALSO).split('.')
  const certo = timingSafeEqual(await derivar(senha, Buffer.from(sal, 'base64url')), Buffer.from(chave, 'base64url'))
  return certo && !!hash
}
export const novoToken = (bytes = 24) => randomBytes(bytes).toString('base64url')
export const resumo = (t: string) => createHash('sha256').update(t).digest('hex')

const LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export const novoCodigo = () => Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join('')

/** Conta a tentativa e devolve false quando passa do limite na janela. */
export async function dentroDoLimite(chave: string, maximo: number, minutos: number) {
  const k = resumo(chave)
  return comoSistema(async (t) => {
    await t.q(`delete from app.tentativas where em < now() - interval '1 day'`)
    await t.q('insert into app.tentativas (chave) values ($1)', [k])
    const [{ n }] = await t.q<{ n: number }>(`select count(*)::int n from app.tentativas where chave = $1 and em > now() - make_interval(mins => $2::int)`, [k, minutos])
    return n <= maximo
  })
}

export type TipoSessao = 'usuario' | 'conta'
export async function abrirSessao(t: Tx, tipo: TipoSessao, donoId: string) {
  const token = novoToken(32)
  await t.q('delete from app.sessoes where expira_em < now()')
  await t.q(`insert into app.sessoes (token_hash, tipo, dono_id, expira_em) values ($1, $2, $3, now() + interval '30 days')`, [resumo(token), tipo, donoId])
  return token
}
/** Link de uso único para criar ou trocar a senha. */
export async function criarLinkSenha(t: Tx, tipo: TipoSessao, donoId: string) {
  const token = novoToken(32)
  await t.q('delete from app.links_senha where tipo = $1 and dono_id = $2', [tipo, donoId])
  await t.q(`insert into app.links_senha (token_hash, tipo, dono_id, expira_em) values ($1, $2, $3, now() + interval '3 days')`, [resumo(token), tipo, donoId])
  return token
}
export async function usarLinkSenha(token: string, senha: string): Promise<boolean> {
  const hash = await criarHash(senha)
  return comoSistema(async (t) => {
    const [l] = await t.q(`update app.links_senha set usado_em = now() where token_hash = $1 and usado_em is null and expira_em > now() returning tipo, dono_id`, [resumo(token)])
    if (!l) return false
    await t.q(`update app.${l.tipo === 'usuario' ? 'usuarios' : 'contas'} set senha_hash = $2 where id = $1`, [l.dono_id, hash])
    await t.q('delete from app.sessoes where tipo = $1 and dono_id = $2', [l.tipo, l.dono_id])
    return true
  })
}
