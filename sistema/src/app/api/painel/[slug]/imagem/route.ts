import { Aviso, responder } from '@/lib/acao'
import { comLoja } from '@/lib/banco/conexao'
import { tratarFoto } from '@/lib/imagem'
import { podeAlterar } from '@/lib/sessao'

const MAXIMO = 4 * 1024 * 1024
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const r = await responder(async () => {
    const a = await podeAlterar((await params).slug)
    if (Number(req.headers.get('content-length') ?? 0) > MAXIMO) throw new Aviso('A foto é grande demais. Use uma de até 4 MB.')
    const bruto = Buffer.from(await req.arrayBuffer())
    if (bruto.length > MAXIMO) throw new Aviso('A foto é grande demais. Use uma de até 4 MB.')
    const dados = await tratarFoto(bruto)
    const [{ id }] = await comLoja(a.loja.id, (t) => t.q<{ id: string }>('insert into app.imagens (loja_id, dados) values ($1, $2) returning id', [a.loja.id, dados]))
    return id
  })
  return Response.json(r, { status: r.ok ? 200 : 400 })
}
