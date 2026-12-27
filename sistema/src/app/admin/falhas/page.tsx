import { listarErros } from '@/lib/admin'

export default async function Falhas() {
  const erros = await listarErros()
  return (
    <div className="max-w-4xl"><h1 className="mb-1 text-3xl font-bold tracking-tight">Falhas</h1><p className="mb-5 text-tinta2">Erros que aconteceram nos últimos 30 dias, para quem cuida do sistema investigar.</p>
      <ul className="divide-y divide-linha overflow-hidden rounded-loja bg-papel">{erros.map((e, i) => <li key={i} className="grid gap-x-4 p-4 sm:grid-cols-[9rem_1fr_auto]"><span className="text-sm text-tinta2">{new Date(e.ultimo).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}</span><span className="min-w-0 break-words"><strong>{e.caminho}</strong><span className="block text-sm">{e.mensagem}</span></span><span className="text-sm text-tinta2">{e.n} {e.n === 1 ? 'vez' : 'vezes'}</span></li>)}{!erros.length && <li className="p-6 text-tinta2">Nenhuma falha registrada.</li>}</ul>
    </div>
  )
}
