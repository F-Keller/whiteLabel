import { comoSistema } from './banco/conexao'

/** Guarda a falha para aparecer no painel do sistema. Códigos secretos dos links são cortados. */
export async function registrarErro(caminho: string, erro: unknown) {
  console.error(erro)
  const limpo = caminho.split('?')[0].replace(/[A-Za-z0-9_-]{24,}/g, '…').slice(0, 200)
  const texto = (erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro)).slice(0, 400)
  await comoSistema(async (t) => {
    await t.q(`delete from app.erros where em < now() - interval '30 days'`)
    await t.q('insert into app.erros (caminho, mensagem) values ($1, $2)', [limpo, texto])
  }).catch(() => { /* o banco pode ser a própria falha */ })
}
