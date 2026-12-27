import sharp from 'sharp'
import { z } from 'zod'
import { comoSistema } from '@/lib/banco/conexao'

const LARGURAS = [200, 480, 900]

/** Imagens nunca mudam: uma foto nova recebe outro endereço. Por isso o cache é permanente. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 })
  const [img] = await comoSistema((t) => t.q<{ dados: Uint8Array }>('select dados from app.imagens where id = $1', [id]))
  if (!img) return new Response(null, { status: 404 })
  const p = new URL(req.url).searchParams
  let dados: Uint8Array = img.dados
  let tipo = 'image/webp'
  if (p.get('f') === 'jpg') {
    // WhatsApp e Instagram não aceitam WebP na prévia do link.
    dados = await sharp(dados).resize(1200, 630, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 82 }).toBuffer()
    tipo = 'image/jpeg'
  } else if (LARGURAS.includes(Number(p.get('w')))) dados = await sharp(dados).resize({ width: Number(p.get('w')), withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  return new Response(new Uint8Array(dados), { headers: { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=31536000, immutable' } })
}
