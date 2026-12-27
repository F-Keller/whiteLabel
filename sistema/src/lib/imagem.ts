import sharp from 'sharp'
import { Aviso } from './acao'

/** Confere se é foto, gira conforme a câmera, reduz e grava sem os metadados (como a localização). */
export async function tratarFoto(bruto: Buffer): Promise<Buffer> {
  const img = sharp(bruto, { limitInputPixels: 40_000_000 })
  const formato = await img.metadata().then((m) => m.format, () => undefined)
  if (!formato || !['jpeg', 'png', 'webp', 'heif', 'gif'].includes(formato)) throw new Aviso('Este arquivo não é uma foto. Use JPG, PNG ou WebP.')
  return img.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
}
