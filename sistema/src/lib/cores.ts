type Rgb = [number, number, number]
export const corValida = (h: string) => /^#[0-9a-f]{6}$/i.test(h)
const rgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb
const hex = (c: Rgb) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')
const luz = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contraste(a: string, b: string) {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
export const misturar = (a: string, b: string, p: number): string => {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i] - v) * p) as Rgb)
}
/** Aproxima a cor do preto ou do branco até ficar legível sobre o fundo. */
export function legivel(cor: string, fundo: string, alvo = 4.5): string {
  const destino = contraste('#000000', fundo) >= contraste('#ffffff', fundo) ? '#000000' : '#ffffff'
  for (let p = 0; p <= 1; p += 0.05) {
    const c = misturar(cor, destino, p)
    if (contraste(c, fundo) >= alvo) return c
  }
  return destino
}
export const textoSobre = (fundo: string) => (contraste('#ffffff', fundo) >= 4.5 ? '#ffffff' : legivel(misturar(fundo, '#000000', 0.82), fundo))

/** Variáveis CSS da loja. Toda combinação de texto e fundo sai com contraste mínimo de 4,5. */
export function variaveisDoTema(t: { primaria: string; fundo: string; cantos: number }) {
  const claro = contraste('#000000', t.fundo) >= contraste('#ffffff', t.fundo)
  const ponta = claro ? '#000000' : '#ffffff'
  const tinta = legivel(misturar(t.primaria, ponta, 0.86), t.fundo, 10)
  const papel = claro ? misturar(t.fundo, '#ffffff', 0.72) : misturar(t.fundo, '#ffffff', 0.07)
  return {
    '--primaria': t.primaria,
    '--sobre-primaria': textoSobre(t.primaria),
    '--primaria-texto': legivel(legivel(t.primaria, t.fundo), papel),
    '--fundo': t.fundo,
    '--papel': papel,
    '--tinta': tinta,
    '--tinta-2': legivel(legivel(misturar(tinta, t.fundo, 0.32), t.fundo), papel),
    '--linha': misturar(t.fundo, tinta, 0.14),
    '--suave': misturar(t.fundo, t.primaria, 0.1),
    '--cantos': `${t.cantos}px`,
  } as Record<string, string>
}
