import sharp from 'sharp'

const quadro = (w: number, h: number, corpo: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${corpo}</svg>`
export const paraWebp = (svg: string) => sharp(Buffer.from(svg)).webp({ quality: 86 }).toBuffer()

// Lanches -----------------------------------------------------------------------
type Camada = 'alface' | 'tomate' | 'queijo' | 'carne' | 'bacon' | 'ovo' | 'cebola' | 'frango' | 'molho'
const ALTURA: Record<Camada, number> = { alface: 46, tomate: 30, queijo: 18, carne: 74, bacon: 34, ovo: 40, cebola: 26, frango: 78, molho: 20 }

function camada(c: Camada, y: number): string {
  const onda = (cor: string, amp: number, passo: number, x0 = 130, x1 = 670) => {
    let d = `M${x0} ${y} `
    for (let x = x0, i = 0; x < x1; x += passo, i++) d += `q${passo / 2} ${i % 2 ? -amp : amp} ${passo} 0 `
    return `<path d="${d} l-14 26 H${x0 + 14}Z" fill="${cor}"/>`
  }
  switch (c) {
    case 'alface': return onda('#4C9F38', 34, 45, 118, 680) + onda('#7CC04B', 20, 45, 128, 672)
    case 'tomate': return `<rect x="150" y="${y}" width="240" height="30" rx="15" fill="#D9341F"/><rect x="410" y="${y}" width="240" height="30" rx="15" fill="#D9341F"/><rect x="166" y="${y + 7}" width="208" height="7" rx="3" fill="#F2705A"/><rect x="426" y="${y + 7}" width="208" height="7" rx="3" fill="#F2705A"/>`
    case 'queijo': return `<path d="M128 ${y}H672L640 ${y + 18}H560L520 ${y + 62}L478 ${y + 18}H330L282 ${y + 50}L236 ${y + 18}H160Z" fill="#FFB81C"/><path d="M128 ${y}H672L662 ${y + 7}H140Z" fill="#FFD25E"/>`
    case 'carne': return `<rect x="132" y="${y}" width="536" height="74" rx="35" fill="#5B2B17"/><rect x="152" y="${y + 9}" width="496" height="16" rx="8" fill="#7D4124"/><g fill="#43200F"><circle cx="220" cy="${y + 46}" r="7"/><circle cx="330" cy="${y + 52}" r="6"/><circle cx="452" cy="${y + 45}" r="8"/><circle cx="570" cy="${y + 51}" r="6"/></g>`
    case 'frango': return `<rect x="132" y="${y}" width="536" height="78" rx="37" fill="#D98A2B"/><path d="M150 ${y + 26}q22 -18 44 0t44 0t44 0t44 0t44 0t44 0t44 0t44 0t44 0t44 0t44 0" fill="none" stroke="#F2B45A" stroke-width="12" stroke-linecap="round"/><g fill="#B96C17"><circle cx="230" cy="${y + 54}" r="7"/><circle cx="390" cy="${y + 58}" r="8"/><circle cx="540" cy="${y + 52}" r="7"/></g>`
    case 'bacon': return [0, 1].map((i) => `<path d="M${140 + i * 262} ${y + 14}q32 -28 64 0t64 0t64 0t64 0" fill="none" stroke="#A62B1F" stroke-width="30" stroke-linecap="round"/><path d="M${140 + i * 262} ${y + 11}q32 -28 64 0t64 0t64 0t64 0" fill="none" stroke="#F2A48D" stroke-width="8" stroke-linecap="round"/>`).join('')
    case 'ovo': return `<path d="M170 ${y + 40}q-20 -34 60 -32q60 -34 170 -22q120 -16 190 22q70 6 40 34q-40 26 -110 12q-90 22 -180 6q-110 20 -170 -20Z" fill="#FFFDF4"/><ellipse cx="400" cy="${y + 8}" rx="82" ry="30" fill="#FFA914"/><ellipse cx="376" cy="${y - 1}" rx="26" ry="8" fill="#FFD479"/>`
    case 'cebola': return [0, 1, 2, 3].map((i) => `<rect x="${152 + i * 126}" y="${y + 3}" width="118" height="20" rx="10" fill="#F3E3F0" stroke="#A85A9C" stroke-width="7"/>`).join('')
    case 'molho': return `<path d="M140 ${y}H660q8 20 -20 20q-14 0 -18 22q-14 20 -26 0q-6 -22 -40 -22H250q-20 0 -24 34q-14 18 -28 0q-4 -34 -30 -34q-34 0 -28 -20Z" fill="#F0E2BD"/>`
  }
}
export function lanche(fundo: string, camadas: Camada[], pao: 'brioche' | 'australiano' = 'brioche') {
  const [claro, medio, escuro] = pao === 'brioche' ? ['#F6B75A', '#DE8B2F', '#B96A1B'] : ['#8A5630', '#6B3E1F', '#4E2B13']
  const altura = camadas.reduce((s, c) => s + ALTURA[c], 0)
  const topo = 400 - (altura + 272) / 2 + 172
  let y = topo + 12
  const meio: string[] = []
  for (const c of camadas) { meio.unshift(camada(c, y)); y += ALTURA[c] }
  const sementes = [[270, -112, -20], [345, -140, 10], [430, -146, -8], [510, -124, 24], [310, -76, 14], [400, -100, 0], [480, -84, -16], [560, -78, 30], [235, -66, -30]]
  return quadro(800, 800, `<rect width="800" height="800" fill="${fundo}"/>
    <ellipse cx="400" cy="${y + 92}" rx="330" ry="30" fill="#000" opacity=".16"/>
    <path d="M136 ${y - 6}H664Q672 ${y + 84} 596 ${y + 88}H204Q128 ${y + 84} 136 ${y - 6}Z" fill="${medio}"/><path d="M136 ${y - 6}H664L660 ${y + 16}H140Z" fill="#FBE3B4"/>
    ${meio.join('')}
    <path d="M124 ${topo + 6}Q112 ${topo - 176} 400 ${topo - 180}T676 ${topo + 6}Q676 ${topo + 18} 660 ${topo + 18}H140Q124 ${topo + 18} 124 ${topo + 6}Z" fill="${medio}"/>
    <path d="M150 ${topo - 24}Q150 ${topo - 160} 400 ${topo - 164}Q560 ${topo - 160} 620 ${topo - 84}Q500 ${topo - 130} 370 ${topo - 116}Q210 ${topo - 100} 150 ${topo - 24}Z" fill="${claro}"/>
    <path d="M124 ${topo + 6}Q124 ${topo + 18} 140 ${topo + 18}H660Q676 ${topo + 18} 676 ${topo + 6}Z" fill="${escuro}"/>
    <g fill="#FFF3D6">${sementes.map(([x, dy, r]) => `<ellipse cx="${x}" cy="${topo + dy}" rx="13" ry="7" transform="rotate(${r} ${x} ${topo + dy})"/>`).join('')}</g>`)
}
export function fritas(fundo: string, extra?: 'cheddar') {
  const palitos = Array.from({ length: 13 }, (_, i) => {
    const x = 236 + i * 26, h = 230 + ((i * 67) % 110), r = (i - 6) * 2.6
    return `<g transform="rotate(${r} ${x} 520)"><rect x="${x}" y="${470 - h}" width="34" height="${h + 90}" rx="6" fill="${i % 3 ? '#FFC93C' : '#F5AE1E'}"/><rect x="${x + 5}" y="${476 - h}" width="8" height="${h + 60}" rx="4" fill="#FFE08A"/></g>`
  }).join('')
  const molho = extra ? `<path d="M236 300q40 -40 90 -14q60 -44 130 -6q70 -24 110 30q10 40 -20 40q-10 60 -30 60t-24 -56q-50 -10 -70 6q-6 74 -30 74t-24 -80q-60 -6 -70 14q-6 40 -24 40t-20 -50q-40 -20 -18 -58Z" fill="#FF9E1B"/><g fill="#A62B1F"><rect x="300" y="300" width="40" height="16" rx="6" transform="rotate(20 320 308)"/><rect x="420" y="286" width="44" height="16" rx="6" transform="rotate(-14 440 294)"/><rect x="500" y="318" width="36" height="16" rx="6" transform="rotate(32 518 326)"/></g>` : ''
  return quadro(800, 800, `<rect width="800" height="800" fill="${fundo}"/><ellipse cx="400" cy="708" rx="210" ry="22" fill="#000" opacity=".16"/>${palitos}${molho}
    <path d="M200 430Q400 540 600 430L556 690Q552 706 536 706H264Q248 706 244 690Z" fill="#C8102E"/><path d="M200 430Q400 540 600 430L594 466Q400 574 206 466Z" fill="#E8483F"/><path d="M360 590l40 -44l40 44l-40 44Z" fill="#FFC21A"/>`)
}
export function hotdog(fundo: string) {
  let z = 'M190 392'
  for (let i = 0; i < 11; i++) z += `q19 ${i % 2 ? 46 : -46} 38 0`
  return quadro(800, 800, `<rect width="800" height="800" fill="${fundo}"/><g transform="rotate(-14 400 400)"><ellipse cx="400" cy="560" rx="320" ry="26" fill="#000" opacity=".16"/>
    <rect x="96" y="330" width="608" height="210" rx="105" fill="#DE8B2F"/><rect x="120" y="300" width="560" height="120" rx="60" fill="#F6B75A"/>
    <rect x="70" y="342" width="660" height="104" rx="52" fill="#B8351C"/><rect x="100" y="354" width="600" height="20" rx="10" fill="#DB5D3E"/>
    <path d="${z}" fill="none" stroke="#FFC21A" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M100 440Q400 500 700 440Q690 548 596 548H204Q110 548 100 440Z" fill="#E89B3E"/></g>`)
}
export function copo(fundo: string, liquido: string, tipo: 'suco' | 'shake' | 'lata') {
  if (tipo === 'lata') return quadro(800, 800, `<rect width="800" height="800" fill="${fundo}"/><ellipse cx="400" cy="690" rx="170" ry="22" fill="#000" opacity=".16"/>
    <path d="M280 170H520L548 214V640L520 686H280L252 640V214Z" fill="${liquido}"/><path d="M280 170H520L548 214H252Z" fill="#D8DEE6"/><ellipse cx="400" cy="170" rx="120" ry="20" fill="#EEF2F6"/><ellipse cx="400" cy="168" rx="34" ry="8" fill="#9AA6B4"/><path d="M252 640L280 686H520L548 640Z" fill="#D8DEE6"/>
    <rect x="280" y="226" width="30" height="404" rx="15" fill="#fff" opacity=".28"/><circle cx="410" cy="428" r="86" fill="#fff" opacity=".94"/><path d="M360 440q50 -90 100 -20q-20 70 -70 60q-30 -8 -30 -40Z" fill="${liquido}"/>`)
  const topo = tipo === 'shake'
    ? `<path d="M262 262q-10 -70 60 -76q20 -70 90 -60q70 -10 84 58q64 8 48 78Z" fill="#FFF7EA"/><path d="M300 236q40 -40 90 -16M400 170q40 -14 66 20" fill="none" stroke="#EADBC2" stroke-width="10" stroke-linecap="round"/><circle cx="420" cy="112" r="30" fill="#C8102E"/><path d="M424 86q6 -34 34 -40" stroke="#4C7A2A" stroke-width="7" fill="none" stroke-linecap="round"/>`
    : `<g fill="#fff" opacity=".75"><rect x="316" y="300" width="70" height="70" rx="14" transform="rotate(14 350 335)"/><rect x="420" y="318" width="64" height="64" rx="14" transform="rotate(-18 452 350)"/></g><circle cx="540" cy="246" r="62" fill="#FFB81C"/><circle cx="540" cy="246" r="48" fill="#FFE08A"/><path d="M540 200v92M494 246h92M508 214l64 64M572 214l-64 64" stroke="#FFB81C" stroke-width="7"/>`
  return quadro(800, 800, `<rect width="800" height="800" fill="${fundo}"/><ellipse cx="400" cy="708" rx="160" ry="20" fill="#000" opacity=".16"/>
    <rect x="452" y="60" width="26" height="420" rx="13" fill="#C8102E" transform="rotate(12 465 270)"/>
    <path d="M250 240H550L512 690Q510 706 494 706H306Q290 706 288 690Z" fill="#fff" opacity=".45"/><path d="M256 290H544L510 684Q508 696 496 696H304Q292 696 290 684Z" fill="${liquido}"/>${topo}
    <path d="M290 280L318 660" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".4"/>`)
}
export function brownie(fundo: string) {
  return quadro(800, 800, `<rect width="800" height="800" fill="${fundo}"/><ellipse cx="400" cy="640" rx="300" ry="50" fill="#fff"/><ellipse cx="400" cy="630" rx="250" ry="34" fill="#EDE6DC"/>
    <path d="M200 420L420 350L620 430L400 520Z" fill="#6B3A20"/><path d="M200 420L400 520V640L200 540Z" fill="#4A2512"/><path d="M620 430L400 520V640L620 548Z" fill="#592E18"/>
    <circle cx="410" cy="330" r="104" fill="#FFF4DC"/><path d="M322 300q30 -80 110 -66q70 10 82 80q-30 -10 -40 30q-20 40 -44 0q-24 -30 -50 6q-34 30 -58 -50Z" fill="#7A3E1D"/><path d="M360 270q30 -24 60 -14" stroke="#B4713F" stroke-width="9" fill="none" stroke-linecap="round"/>`)
}
export const capaLanches = () => {
  const bloco = (svg: string, x: number, y: number, e: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${e}) translate(-400 -400)">${svg.replace(/<\/?svg[^>]*>/g, '').replace(/<rect width="800" height="800"[^>]*>/, '')}</g>`
  return quadro(1600, 640, `<rect width="1600" height="640" fill="#FFC21A"/><path d="M0 470Q400 400 800 470T1600 450V640H0Z" fill="#F5A800"/>
    ${bloco(fritas('#000'), 180, 330, 0.62, -9)}${bloco(copo('#000', '#7A2E12', 'suco'), 560, 330, 0.6, 5)}${bloco(lanche('#000', ['alface', 'tomate', 'queijo', 'carne', 'queijo', 'bacon', 'carne']), 960, 330, 0.76, 0)}${bloco(hotdog('#000'), 1400, 340, 0.56, 6)}`)
}

// Roupas no varal ------------------------------------------------------------------
type Peca = 'camiseta' | 'moletom' | 'calca' | 'vestido' | 'camisa' | 'saia' | 'bone' | 'jaqueta'
const escurecer = (h: string, p: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('')

/** Peça desenhada em 600x720, presa pelo topo em y=0. */
function peca(t: Peca, cor: string, detalhe: string): string {
  const s = escurecer(cor, 0.16), f = escurecer(cor, 0.32)
  switch (t) {
    case 'camiseta': return `<path d="M200 20L92 66L20 216L118 262L146 214V620H454V214L482 262L580 216L508 66L400 20Q300 96 200 20Z" fill="${cor}"/><path d="M200 20Q300 96 400 20L378 8Q300 62 222 8Z" fill="${s}"/><path d="M146 214L158 130M454 214L442 130" stroke="${s}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M330 620Q352 470 336 330" stroke="${s}" stroke-width="6" fill="none" stroke-linecap="round"/>${detalhe === '-' ? '' : `<path d="M206 300q47 -46 94 0t94 0v40q-47 46 -94 0t-94 0Z" fill="${detalhe}"/>`}`
    case 'moletom': return `<path d="M196 40L92 90L20 470L108 496L146 290V640H454V290L492 496L580 470L508 90L404 40Z" fill="${cor}"/><path d="M190 50Q206 -20 300 -20T410 50Q380 130 300 130T190 50Z" fill="${s}"/><path d="M226 52Q240 14 300 14T374 52Q350 98 300 98T226 52Z" fill="${f}"/><path d="M270 108v104M330 108v88" stroke="${detalhe}" stroke-width="9" stroke-linecap="round"/><path d="M200 440H400L430 560H170Z" fill="${s}"/><path d="M146 612H454V652H146ZM18 462L110 490L104 522L12 494ZM582 462L490 490L496 522L588 494Z" fill="${f}"/>`
    case 'calca': return `<path d="M150 0H450L492 690H336L300 230L264 690H108Z" fill="${cor}"/><path d="M150 0H450L454 52H146Z" fill="${s}"/><path d="M300 52V230M160 60Q170 130 222 130M440 60Q430 130 378 130" stroke="${detalhe}" stroke-width="6" fill="none"/><circle cx="300" cy="27" r="11" fill="${detalhe}"/><path d="M204 260L190 660M396 260L410 660" stroke="${s}" stroke-width="8" stroke-linecap="round"/><path d="M110 652H267L264 690H108ZM333 652H490L492 690H336Z" fill="${s}"/>`
    case 'vestido': return `<path d="M210 0L190 96Q214 200 200 270L84 640Q300 700 516 640L400 270Q386 200 410 96L390 0L360 0Q352 84 300 84T240 0Z" fill="${cor}"/><path d="M200 270Q300 300 400 270L408 296Q300 326 192 296Z" fill="${s}"/><path d="M236 330L180 650M300 336V668M364 330L420 650" stroke="${s}" stroke-width="7" stroke-linecap="round"/><g fill="${detalhe}">${[[170, 520], [250, 440], [346, 500], [430, 560], [300, 600], [220, 590], [380, 400], [250, 180], [346, 170], [300, 236]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13"/>`).join('')}</g>`
    case 'camisa': return `<path d="M206 14L92 62L24 430L112 452L146 250V640Q300 662 454 640V250L488 452L576 430L508 62L394 14L300 60Z" fill="${cor}"/><path d="M206 14L300 60L250 118L190 40ZM394 14L300 60L350 118L410 40Z" fill="${s}"/><path d="M300 60V648" stroke="${s}" stroke-width="7"/><g fill="${detalhe}">${[150, 240, 330, 420, 510, 600].map((y) => `<circle cx="314" cy="${y}" r="8"/>`).join('')}</g><path d="M344 210H424V284L384 304L344 284Z" fill="${s}"/>`
    case 'jaqueta': return `<path d="M200 10L92 66L22 460L118 486L146 270V560H454V270L482 486L578 460L508 66L400 10Z" fill="${cor}"/><path d="M200 10L300 80L262 170L176 40ZM400 10L300 80L338 170L424 40Z" fill="${s}"/><path d="M300 80V560" stroke="${f}" stroke-width="9"/><path d="M180 220H270V300H180ZM330 220H420V300H330Z" fill="${s}"/><path d="M180 220H270V242H180ZM330 220H420V242H330Z" fill="${f}"/><g fill="${detalhe}"><circle cx="225" cy="252" r="8"/><circle cx="375" cy="252" r="8"/>${[130, 230, 330, 430, 530].map((y) => `<circle cx="282" cy="${y}" r="9"/>`).join('')}</g><path d="M146 524H454V572H146Z" fill="${f}"/>`
    case 'saia': return `<path d="M176 0H424L540 560Q300 640 60 560Z" fill="${cor}"/><path d="M176 0H424L432 46H168Z" fill="${s}"/>${[-3, -2, -1, 0, 1, 2, 3].map((i) => `<path d="M${300 + i * 34} 50L${300 + i * 68} ${600 - Math.abs(i) * 9}" stroke="${i % 2 ? s : detalhe}" stroke-width="${i % 2 ? 9 : 5}"/>`).join('')}`
    case 'bone': return `<path d="M110 330Q110 90 310 90T500 330Z" fill="${cor}"/><path d="M310 90V330M210 116Q170 210 176 330M410 116Q446 210 440 330" stroke="${s}" stroke-width="7" fill="none"/><path d="M100 326Q320 270 520 330Q640 380 590 420Q420 350 110 386Z" fill="${s}"/><circle cx="310" cy="90" r="15" fill="${f}"/><circle cx="310" cy="236" r="46" fill="${detalhe}"/>`
  }
}
const pregador = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M-15 -40H15L11 44H-11Z" fill="#E7B878"/><path d="M-15 -40H0V44H-11Z" fill="#CF9A55"/><rect x="-17" y="-8" width="34" height="9" rx="4" fill="#8A97A6"/></g>`
const TOPO: Record<Peca, [number, number, number]> = { camiseta: [150, 450, 40], moletom: [130, 470, 74], calca: [180, 420, 8], vestido: [222, 378, 4], camisa: [140, 460, 42], jaqueta: [140, 460, 40], saia: [200, 400, 6], bone: [220, 400, 108] }

export function noVaral(fundo: string, t: Peca, cor: string, detalhe: string) {
  const [a, b, y] = TOPO[t]
  const e = 1.02, dx = 400 - 300 * e, dy = 176 - y * e
  return quadro(800, 1000, `<rect width="800" height="1000" fill="${fundo}"/><path d="M-10 150Q400 196 810 150" stroke="#3D4A5C" stroke-width="6" fill="none"/>
    <g transform="translate(${dx} ${dy}) scale(${e})">${peca(t, cor, detalhe)}</g>${pregador(dx + a * e, 172)}${pregador(dx + b * e, 172)}`)
}
export function capaVaral() {
  const itens: [Peca, string, string][] = [['vestido', '#F2B705', '#FFF6D6'], ['camiseta', '#F4F6FA', '#27408B'], ['calca', '#27408B', '#F2B705'], ['moletom', '#E4572E', '#FFF3EC'], ['camisa', '#9CC5E8', '#27408B'], ['saia', '#1F7A5C', '#CFEBDD'], ['jaqueta', '#4A6FB5', '#F2B705']]
  const y = (x: number) => 84 + 64 * (1 - ((x - 800) / 800) ** 2)
  return quadro(1600, 640, `<rect width="1600" height="640" fill="#BFDDF2"/><circle cx="1380" cy="470" r="230" fill="#D7EAF7"/><circle cx="240" cy="520" r="280" fill="#D7EAF7"/><circle cx="560" cy="640" r="200" fill="#E6F2FA"/>
    <path d="M-10 84Q800 212 1610 84" stroke="#2F3E55" stroke-width="5" fill="none"/>
    ${itens.map(([t, c, d], i) => {
      const x = 130 + i * 224, [a, b, tp] = TOPO[t], e = 0.36, r = [-2, 1.5, -1, 2, -1.5, 1, -2][i]
      return `<g transform="translate(${x} ${y(x)}) rotate(${r})"><g transform="translate(${-300 * e} ${10 - tp * e}) scale(${e})">${peca(t, c, d)}</g><g transform="scale(.62)">${pregador(((a - 300) * e) / 0.62, 4)}${pregador(((b - 300) * e) / 0.62, 4)}</g></g>`
    }).join('')}`)
}

export function logo(texto: string, fundo: string, cor: string, forma: 'redonda' | 'quadrada' = 'redonda') {
  const f = forma === 'redonda' ? `<circle cx="200" cy="200" r="200" fill="${fundo}"/>` : `<rect width="400" height="400" fill="${fundo}"/>`
  const letras = texto.replace(/[<>&"]/g, '').slice(0, 2).toUpperCase()
  return quadro(400, 400, `${f}<text x="200" y="${letras.length > 1 ? 262 : 276}" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="${letras.length > 1 ? 176 : 220}" fill="${cor}">${letras}</text>`)
}
