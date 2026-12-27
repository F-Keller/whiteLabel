import {
  type BufferGeometry, BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, type Material, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Shape, SphereGeometry, SplineCurve, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Tudo é modelado em código, em unidades de mais ou menos 1. Não há arquivo de modelo para baixar. */
type Ponto = [number, number]
type Trio = [number, number, number]
const mat = (color: string, o: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) => new MeshStandardMaterial({ color, roughness: 0.52, metalness: 0, ...o })
function peca(g: BufferGeometry, m: Material, p: Trio = [0, 0, 0], r: Trio = [0, 0, 0]) {
  const x = new Mesh(g, m)
  x.position.set(...p); x.rotation.set(...r)
  return x
}
const torno = (pts: Ponto[], redondo = true) => {
  const v = pts.map(([x, y]) => new Vector2(x, y))
  return new LatheGeometry(redondo ? new SplineCurve(v).getPoints(30) : v, 56)
}
const extrudar = (s: Shape, depth: number, bevel = 0.05) => {
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 18 })
  g.translate(0, 0, -depth / 2)
  return g
}
const caixa = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 4, r)
const grupo = (...x: Object3D[]) => { const g = new Group(); g.add(...x); return g }
/** Números que parecem aleatórios, mas saem iguais toda vez. */
const sorte = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }

function pintar(l: number, a: number, desenhar: (c: CanvasRenderingContext2D) => void) {
  const tela = document.createElement('canvas')
  tela.width = l; tela.height = a
  desenhar(tela.getContext('2d')!)
  const t = new CanvasTexture(tela)
  t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  return t
}
const letra = (peso: number, px: number) => `${peso} ${px}px ${getComputedStyle(document.documentElement).getPropertyValue('--f-schibsted') || 'system-ui'}, system-ui, sans-serif`
const adesivo = (t: CanvasTexture, l: number, a: number) => new Mesh(new PlaneGeometry(l, a), new MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 }))

/** Superfície redonda e ondulada: alface e ovo. */
function folha(raio: (a: number) => number, altura: (a: number, v: number) => number, cor: string) {
  const g = new PlaneGeometry(1, 1, 110, 7)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) + 0.5) * Math.PI * 2, v = 0.5 - p.getY(i), r = raio(a) * (0.12 + v * 0.88)
    p.setXYZ(i, Math.cos(a) * r, altura(a, v), Math.sin(a) * r)
  }
  g.computeVertexNormals()
  return new Mesh(g, mat(cor, { side: DoubleSide, roughness: 0.6 }))
}
function disco(raio: number, altura: number, cor: string, rugoso = 0) {
  const g = torno([[0, 0], [raio * 0.9, 0], [raio, altura * 0.45], [raio * 0.92, altura * 0.95], [0, altura]])
  if (rugoso) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 13 + p.getY(i) * 9) + Math.sin(p.getZ(i) * 15)) * rugoso; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) }
    g.computeVertexNormals()
  }
  return new Mesh(g, mat(cor, { roughness: rugoso ? 0.85 : 0.5 }))
}

export type Burger = Group & { camadas: { nome: string; no: Object3D; y: number }[] }
export function burger(): Burger {
  const pao = mat('#e2932f', { roughness: 0.42 })
  const base = grupo(peca(torno([[0, 0], [0.86, 0], [1.02, 0.12], [1.0, 0.3], [0.94, 0.33]]), pao), peca(new CylinderGeometry(0.95, 0.95, 0.03, 48), mat('#fbe2ae'), [0, 0.32, 0]))
  const alface = folha((a) => 1.13 + Math.sin(a * 9) * 0.05, (a, v) => (Math.sin(a * 13) * 0.075 + Math.sin(a * 5 + 1) * 0.04) * v ** 2, '#6fbf3a')
  const tomate = grupo(...[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3; return peca(new CylinderGeometry(0.46, 0.46, 0.09, 36), mat('#e23a26', { roughness: 0.32 }), [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]) }))
  const carne = disco(1.06, 0.3, '#6d3218', 0.012)
  const gq = new BoxGeometry(1.76, 0.055, 1.76, 18, 1, 18), pq = gq.attributes.position
  for (let i = 0; i < pq.count; i++) { const d = Math.hypot(pq.getX(i), pq.getZ(i)); if (d > 0.94) pq.setY(i, pq.getY(i) - (d - 0.94) * 0.95) }
  gq.computeVertexNormals()
  const queijo = peca(gq, mat('#ffb71b', { roughness: 0.36 }), [0, 0, 0], [0, Math.PI / 4, 0])
  const tira = (z: number, r: number) => {
    const onda = (l: number, h: number) => { const g = new BoxGeometry(2.42, h, l, 56, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 6.5) * 0.06); g.computeVertexNormals(); return g }
    return grupo(peca(onda(0.36, 0.06), mat('#b2301f', { roughness: 0.4 })), peca(onda(0.11, 0.075), mat('#f6b7a1'), [0, 0, 0.03])).translateZ(z).rotateY(r)
  }
  const bacon = grupo(tira(-0.36, 0.12), tira(0.34, -0.16))
  const ovo = grupo(folha((a) => 1.02 + Math.sin(a * 3) * 0.1 + Math.sin(a * 5 + 2) * 0.06, (_, v) => 0.09 - v ** 4 * 0.13, '#fffdf5'), peca(new SphereGeometry(0.38, 32, 20).scale(1, 0.58, 1), mat('#ffa40f', { roughness: 0.22 }), [0.08, 0.1, 0.05]))
  const cupula: Ponto[] = [[1.0, 0], [1.1, 0.13], [1.02, 0.42], [0.74, 0.68], [0.38, 0.81], [0, 0.85]]
  const perfil = new SplineCurve(cupula.map(([x, y]) => new Vector2(x, y)))
  const sementes = new InstancedMesh(new SphereGeometry(0.055, 10, 8).scale(1, 0.5, 0.62), mat('#fff2d2'), 34), aux = new Object3D()
  for (let i = 0; i < 34; i++) {
    const u = 0.36 + ((i + 0.5) / 34) * 0.62, v = perfil.getPoint(u), q = perfil.getTangent(u), a = i * 2.39996
    aux.position.set(Math.cos(a) * v.x, v.y + 0.005, Math.sin(a) * v.x)
    aux.lookAt(aux.position.x + Math.cos(a) * q.y, aux.position.y - q.x, aux.position.z + Math.sin(a) * q.y)
    aux.rotateX(Math.PI / 2); aux.rotateY(sorte(i) * 6)
    aux.updateMatrix(); sementes.setMatrixAt(i, aux.matrix)
  }
  const topo = grupo(peca(torno(cupula), pao), peca(new CylinderGeometry(1.0, 1.0, 0.03, 48), mat('#fbe2ae')), sementes)
  const lista: [string, Object3D, number][] = [['base', base, 0], ['alface', alface, 0.42], ['tomate', tomate, 0.5], ['carne', carne, 0.55], ['queijo', queijo, 0.88], ['bacon', bacon, 0.98], ['ovo', ovo, 1.04], ['topo', topo, 1.16]]
  const g = new Group() as Burger, meio = new Group()
  meio.position.y = -0.95
  g.camadas = lista.map(([nome, no, y]) => { no.position.y = y; meio.add(no); return { nome, no, y } })
  g.add(meio)
  return g
}

export function fritas() {
  const f = new Shape()
  f.moveTo(-0.68, 0.42); f.quadraticCurveTo(0, 0.04, 0.68, 0.42); f.lineTo(0.5, -0.85); f.quadraticCurveTo(0, -0.95, -0.5, -0.85); f.closePath()
  const los = new Shape(); los.moveTo(0, 0.24); los.lineTo(0.22, 0); los.lineTo(0, -0.24); los.lineTo(-0.22, 0); los.closePath()
  const palitos = new InstancedMesh(caixa(0.13, 1.3, 0.13, 0.025), mat('#ffc638', { roughness: 0.5 }), 26), aux = new Object3D()
  for (let i = 0; i < 26; i++) { const x = ((i % 9) / 8 - 0.5) * 1.06; aux.position.set(x, 0.28 + sorte(i) * 0.38, (Math.floor(i / 9) - 1) * 0.17); aux.rotation.set((sorte(i + 40) - 0.5) * 0.24, sorte(i + 9), -x * 0.34 + (sorte(i + 70) - 0.5) * 0.14); aux.updateMatrix(); palitos.setMatrixAt(i, aux.matrix) }
  return grupo(peca(extrudar(f, 0.5, 0.06), mat('#d3152f', { roughness: 0.4 })), palitos, peca(extrudar(los, 0.02, 0.01), mat('#ffc21a'), [0, -0.4, 0.33]))
}
export function copo() {
  const canudo = new CatmullRomCurve3([new Vector3(0.08, 0.2, 0), new Vector3(0.16, 1.15, 0), new Vector3(0.24, 1.32, 0), new Vector3(0.62, 1.45, 0)])
  return grupo(
    peca(new CylinderGeometry(0.56, 0.4, 1.4, 48), mat('#d3152f', { roughness: 0.4 }), [0, -0.1, 0]), peca(new CylinderGeometry(0.525, 0.463, 0.52, 48).scale(1.012, 1, 1.012), mat('#fff6dc'), [0, 0, 0]),
    peca(torno([[0, 0.12], [0.42, 0.12], [0.5, 0.1], [0.62, 0.08], [0.64, 0], [0.58, -0.04]]), mat('#ffffff', { roughness: 0.3 }), [0, 0.62, 0]), peca(new TubeGeometry(canudo, 40, 0.062, 14), mat('#ffc21a', { roughness: 0.35 })),
  )
}
export function camiseta() {
  const p = ([x, y]: Ponto): Ponto => [(x - 300) / 290, (320 - y) / 290]
  const s = new Shape(), pts: Ponto[] = [[200, 20], [92, 66], [20, 216], [118, 262], [146, 214], [146, 620], [454, 620], [454, 214], [482, 262], [580, 216], [508, 66], [400, 20]]
  pts.forEach((q, i) => (i ? s.lineTo(...p(q)) : s.moveTo(...p(q))))
  s.quadraticCurveTo(...p([300, 104]), ...p([200, 20]))
  const gola = new CatmullRomCurve3([[200, 22], [246, 54], [300, 64], [354, 54], [400, 22]].map((q) => new Vector3(...p(q as Ponto), 0.14)))
  const onda = new Shape()
  const k = (x: number, y: number) => p([x, y])
  onda.moveTo(...k(206, 300)); onda.quadraticCurveTo(...k(253, 254), ...k(300, 300)); onda.quadraticCurveTo(...k(347, 346), ...k(394, 300)); onda.lineTo(...k(394, 346)); onda.quadraticCurveTo(...k(347, 392), ...k(300, 346)); onda.quadraticCurveTo(...k(253, 300), ...k(206, 346)); onda.closePath()
  return grupo(peca(extrudar(s, 0.16, 0.09), mat('#3557c9', { roughness: 0.75 })), peca(new TubeGeometry(gola, 30, 0.055, 12), mat('#22387f', { roughness: 0.7 })), peca(extrudar(onda, 0.02, 0.015), mat('#ffd23f'), [0, 0, 0.18]))
}

export type Sino = Group & { cupula: Object3D; botao: Object3D; ondas: Mesh<TorusGeometry, MeshBasicMaterial>[] }
/** A campainha de balcão: é ela que toca quando o pedido chega. */
export function sino(): Sino {
  const metal = mat('#ffb51f', { metalness: 0.85, roughness: 0.2 })
  const cupula = grupo(peca(torno([[0.93, 0], [0.92, 0.1], [0.8, 0.42], [0.5, 0.68], [0.14, 0.77], [0, 0.78]]), metal), peca(new TorusGeometry(0.93, 0.045, 12, 60), metal, [0, 0, 0], [Math.PI / 2, 0, 0]))
  cupula.position.y = 0.16
  const botao = grupo(peca(new CylinderGeometry(0.07, 0.07, 0.2, 16), mat('#16213a')), peca(new SphereGeometry(0.17, 24, 16).scale(1, 0.62, 1), mat('#e23a26', { roughness: 0.25 }), [0, 0.13, 0]))
  botao.position.y = 1.02
  const base = peca(torno([[0, 0], [1.0, 0], [1.08, 0.07], [1.02, 0.16], [0, 0.17]]), mat('#16213a', { roughness: 0.35 }))
  const ondas = [0, 1, 2].map(() => new Mesh(new TorusGeometry(1, 0.035, 8, 64), new MeshBasicMaterial({ color: '#16213a', transparent: true, opacity: 0, depthWrite: false })))
  ondas.forEach((o) => { o.rotation.x = Math.PI / 2; o.position.y = 0.5 })
  const g = grupo(base, cupula, botao, ...ondas) as Sino
  g.children.forEach((c) => (c.position.y -= 0.5))
  return Object.assign(g, { cupula, botao, ondas })
}
export function cupom() {
  const s = new Shape(), l = 1.25, a = 0.68, r = 0.16
  s.moveTo(-l, -a); s.lineTo(l, -a); s.lineTo(l, -r); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2, true); s.lineTo(l, a); s.lineTo(-l, a); s.lineTo(-l, r); s.absarc(-l, 0, r, Math.PI / 2, -Math.PI / 2, true); s.closePath()
  const t = pintar(640, 340, (c) => { c.fillStyle = '#c8102e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = letra(900, 230); c.fillText('-10%', 320, 158); c.setLineDash([18, 14]); c.lineWidth = 7; c.strokeStyle = '#c8102e'; c.strokeRect(24, 24, 592, 292) })
  const f = adesivo(t, 2.1, 1.14), v = adesivo(t, 2.1, 1.14)
  f.position.z = 0.105; v.position.z = -0.105; v.rotation.y = Math.PI
  return grupo(peca(extrudar(s, 0.1, 0.05), mat('#ffd23f', { roughness: 0.45 })), f, v)
}
export function moeda() {
  const t = pintar(256, 256, (c) => { c.fillStyle = '#b36b00'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = letra(900, 120); c.fillText('R$', 128, 136) })
  const ouro = mat('#ffc021', { metalness: 0.7, roughness: 0.26 })
  const f = adesivo(t, 1.3, 1.3), v = adesivo(t, 1.3, 1.3)
  f.position.z = 0.085; v.position.z = -0.085; v.rotation.y = Math.PI
  return grupo(peca(new CylinderGeometry(0.92, 0.92, 0.14, 48), ouro, [0, 0, 0], [Math.PI / 2, 0, 0]), peca(new TorusGeometry(0.92, 0.085, 12, 56), ouro), f, v)
}
export function balao() {
  const s = new Shape(), l = 1.05, a = 0.72, r = 0.42
  s.moveTo(-l + r, -a); s.lineTo(0.35, -a); s.lineTo(0.98, -a - 0.42); s.lineTo(0.86, -a + 0.1); s.quadraticCurveTo(l, -a + 0.2, l, -a + r); s.lineTo(l, a - r); s.quadraticCurveTo(l, a, l - r, a); s.lineTo(-l + r, a); s.quadraticCurveTo(-l, a, -l, a - r); s.lineTo(-l, -a + r); s.quadraticCurveTo(-l, -a, -l + r, -a)
  const branco = mat('#ffffff', { roughness: 0.35 })
  const risco = (x: number, y: number, h: number, z: number, rz: number) => peca(new CapsuleGeometry(0.085, h, 8, 14), branco, [x, y, z], [0, 0, rz])
  const certo = (dx: number, z: number) => [risco(-0.42 + dx, -0.08, 0.28, z, 0.78), risco(-0.03 + dx, 0.06, 0.62, z, -0.7)]
  return grupo(peca(extrudar(s, 0.3, 0.1), mat('#16a765', { roughness: 0.34 })), ...certo(-0.1, 0.28), ...certo(0.36, 0.28))
}
export function comanda() {
  const s = new Shape(), l = 0.8, a = 1.1, n = 7
  s.moveTo(-l, a); s.lineTo(l, a); s.lineTo(l, -a)
  for (let i = 0; i < n; i++) { const x = l - (i * 2 * l) / n; s.lineTo(x - l / n, -a + 0.13); s.lineTo(x - (2 * l) / n, -a) }
  s.closePath()
  const t = pintar(384, 512, (c) => {
    c.fillStyle = '#ffe27a'; c.fillRect(0, 0, 384, 112); c.fillStyle = '#16213a'; c.font = letra(900, 82); c.fillText('JJV5', 26, 86); c.font = letra(700, 34); c.fillText('1x X-Salada', 26, 170)
    c.globalAlpha = 0.35;[210, 252, 330, 372].forEach((y, i) => c.fillRect(26, y, [190, 150, 280, 230][i], 15)); c.globalAlpha = 1; c.font = letra(900, 50); c.fillText('R$ 39,40', 26, 470)
  })
  const f = adesivo(t, 1.56, 2.0)
  f.position.set(0, 0.09, 0.052)
  return grupo(peca(extrudar(s, 0.05, 0.02), mat('#ffffff', { roughness: 0.8 })), f)
}

export type Moto = Group & { rodas: Object3D[] }
export function moto(): Moto {
  const verm = mat('#d3152f', { roughness: 0.32 }), preto = mat('#1b2238', { roughness: 0.6 }), aco = mat('#cfd8e6', { metalness: 0.6, roughness: 0.3 })
  const roda = (x: number) => { const g = grupo(peca(new TorusGeometry(0.29, 0.115, 14, 36), preto), peca(new CylinderGeometry(0.17, 0.17, 0.12, 24), aco, [0, 0, 0], [Math.PI / 2, 0, 0]), peca(caixa(0.4, 0.05, 0.13, 0.02), preto)); g.position.set(x, 0.4, 0); return g }
  const rodas = [roda(-0.86), roda(0.98)]
  const placa = adesivo(pintar(256, 224, (c) => { c.fillStyle = '#ffc21a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = letra(900, 150); c.fillText('BZ', 128, 120) }), 0.66, 0.58), placa2 = placa.clone()
  placa.position.set(-0.82, 1.52, 0.375); placa2.position.set(-0.82, 1.52, -0.375); placa2.rotation.y = Math.PI
  const g = grupo(
    ...rodas,
    peca(caixa(1.06, 0.52, 0.5, 0.2), verm, [-0.5, 0.76, 0]), peca(caixa(1.0, 0.13, 0.46, 0.06), verm, [0.24, 0.48, 0]), peca(caixa(0.15, 1.02, 0.56, 0.07), verm, [0.72, 0.92, 0], [0, 0, 0.22]),
    peca(new CylinderGeometry(0.055, 0.055, 0.9, 12), aco, [0.86, 0.82, 0], [0, 0, 0.26]), peca(new TorusGeometry(0.42, 0.07, 10, 24, Math.PI * 0.8), verm, [0.98, 0.42, 0], [0, 0, 0.3]),
    peca(new SphereGeometry(0.16, 20, 14), mat('#fff3c4', { roughness: 0.15 }), [0.8, 1.32, 0]), peca(new CapsuleGeometry(0.045, 0.72, 6, 12), preto, [0.6, 1.52, 0], [Math.PI / 2, 0, 0]),
    peca(caixa(0.86, 0.15, 0.44, 0.07), preto, [-0.4, 1.08, 0]), peca(caixa(0.74, 0.7, 0.72, 0.07), verm, [-0.82, 1.52, 0]), peca(caixa(0.78, 0.1, 0.76, 0.04), mat('#ffc21a'), [-0.82, 1.88, 0]), placa, placa2,
  ) as Moto
  g.children.forEach((c) => (c.position.y -= 0.95))
  return Object.assign(g, { rodas })
}
export const pino = () => grupo(peca(torno([[0, -1.1], [0.1, -0.86], [0.46, -0.1], [0.62, 0.3], [0.5, 0.68], [0.2, 0.86], [0, 0.88]]), mat('#e23a26', { roughness: 0.28 })), ...[0.5, -0.5].map((z) => peca(new SphereGeometry(0.24, 24, 16).scale(1, 1, 0.55), mat('#ffffff'), [0, 0.3, z])))

export type Frigideira = Group & { carne: Object3D }
export function frigideira(): Frigideira {
  const ferro = mat('#232b40', { roughness: 0.38, metalness: 0.35 })
  const carne = disco(0.66, 0.24, '#6d3218', 0.014)
  return Object.assign(grupo(peca(torno([[0, 0], [0.86, 0], [1.02, 0.08], [1.18, 0.36], [1.12, 0.37], [0.95, 0.12], [0.84, 0.07], [0, 0.07]], false), ferro), peca(caixa(1.35, 0.12, 0.26, 0.06), mat('#e23a26', { roughness: 0.4 }), [1.78, 0.36, 0], [0, 0, 0.1]), carne) as Group, { carne })
}
/** Prato feito: arroz, feijão, bife e salada. */
export function prato() {
  const arroz = new InstancedMesh(new SphereGeometry(0.075, 8, 6).scale(1, 0.55, 0.55), mat('#fffaf0', { roughness: 0.7 }), 170), feijao = new InstancedMesh(new SphereGeometry(0.085, 10, 8).scale(1.25, 0.8, 0.85), mat('#4c1f14', { roughness: 0.25 }), 54), aux = new Object3D()
  for (let i = 0; i < 170; i++) { const a = i * 2.39996, r = 0.47 * Math.sqrt((i + 0.5) / 170); aux.position.set(-0.34 + Math.cos(a) * r, 0.1 + Math.sqrt(Math.max(0, 0.235 - r * r)) * 0.8, -0.3 + Math.sin(a) * r); aux.rotation.set(sorte(i) * 6, sorte(i + 5) * 6, sorte(i + 9) * 6); aux.updateMatrix(); arroz.setMatrixAt(i, aux.matrix) }
  for (let i = 0; i < 54; i++) { const a = i * 2.39996, r = 0.42 * Math.sqrt((i + 0.5) / 54); aux.position.set(0.46 + Math.cos(a) * r, 0.15 + sorte(i) * 0.07, -0.28 + Math.sin(a) * r); aux.rotation.set(sorte(i) * 6, sorte(i + 5) * 6, 0); aux.updateMatrix(); feijao.setMatrixAt(i, aux.matrix) }
  const verde = folha((a) => 0.42 + Math.sin(a * 6) * 0.04, (a, v) => (Math.sin(a * 9) * 0.07 + 0.05) * v, '#6fbf3a')
  verde.position.set(-0.52, 0.14, 0.44)
  const bife = disco(0.5, 0.2, '#7d3a1c', 0.016)
  bife.position.set(0.32, 0.09, 0.42); bife.scale.set(1.15, 1, 0.8)
  return grupo(
    peca(torno([[0, 0], [0.7, 0], [1.24, 0.2], [1.22, 0.25], [0.72, 0.075], [0, 0.07]], false), mat('#ffffff', { roughness: 0.22 })), peca(new TorusGeometry(1.2, 0.03, 8, 64), mat('#24573f'), [0, 0.235, 0], [Math.PI / 2, 0, 0]), arroz,
    peca(new CylinderGeometry(0.48, 0.46, 0.06, 32), mat('#5f2a19', { roughness: 0.2 }), [0.46, 0.11, -0.28]), feijao, bife, verde, ...[0, 1].map((i) => peca(new CylinderGeometry(0.2, 0.2, 0.07, 24), mat('#e23a26', { roughness: 0.3 }), [-0.62 + i * 0.24, 0.24, 0.42 + i * 0.12], [0.25, 0, 0.1])),
  )
}

export type Confete = InstancedMesh & { lancar: (x: number, y: number, e: number) => void; mover: (dt: number) => boolean }
const QUANTOS = 130
export function confete(cores: string[]): Confete {
  const m = new InstancedMesh(new PlaneGeometry(13, 8), new MeshBasicMaterial({ side: DoubleSide }), QUANTOS), cor = new MeshBasicMaterial().color, aux = new Object3D()
  const d = Array.from({ length: QUANTOS }, () => ({ p: new Vector3(), v: new Vector3(), r: 0, g: 0, vida: 0 }))
  for (let i = 0; i < QUANTOS; i++) m.setColorAt(i, cor.set(cores[i % cores.length]))
  m.frustumCulled = false; m.visible = false
  const lancar = (x: number, y: number, e: number) => { d.forEach((c, i) => { const a = sorte(i) * Math.PI * 2, f = (260 + sorte(i + 200) * 620) * e; c.p.set(x, y, 60); c.v.set(Math.cos(a) * f * 0.9, Math.abs(Math.sin(a)) * f + 260 * e, (sorte(i + 90) - 0.35) * 520); c.r = sorte(i + 7) * 6; c.g = 3 + sorte(i + 31) * 9; c.vida = 2.6 + sorte(i + 3) * 1.1 }); m.visible = true }
  const mover = (dt: number) => {
    if (!m.visible) return false
    let vivos = 0
    d.forEach((c, i) => {
      c.vida -= dt; c.v.y -= 760 * dt; c.v.multiplyScalar(1 - 1.15 * dt); c.p.addScaledVector(c.v, dt); c.r += c.g * dt
      aux.position.copy(c.p); aux.rotation.set(c.r, c.r * 0.7, c.r * 0.4); aux.scale.setScalar(Math.max(0, Math.min(1, c.vida * 2)))
      aux.updateMatrix(); m.setMatrixAt(i, aux.matrix); if (c.vida > 0) vivos++
    })
    m.instanceMatrix.needsUpdate = true
    m.visible = vivos > 0
    return m.visible
  }
  return Object.assign(m, { lancar, mover })
}
