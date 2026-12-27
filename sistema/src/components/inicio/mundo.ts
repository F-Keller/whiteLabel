import {
  AmbientLight, DirectionalLight, ExtrudeGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, NeutralToneMapping, type Object3D, Object3D as No, PerspectiveCamera, PMREMGenerator, Scene, Shape, SphereGeometry, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { balao, burger, camiseta, comanda, confete, copo, cupom, frigideira, fritas, moeda, moto, pino, prato, sino } from './objetos'
import { ALTURA, ETAPAS, LARGURA, type Medidas, mistura, PERSPECTIVA, type Pose, trecho, ULTIMA } from './roteiro'

/** Tudo que a cena precisa saber em um quadro. `n` é o momento da animação que está na tela e `ha`, há quantos segundos ele começou. */
export type Estado = { p: number; m: Medidas; fone: Pose; acompanhante: Pose & { v: number }; etapa: number; n: number; ha: number; marca: number; ponteiro: [number, number]; parado: boolean }
export type Mundo = { quadro: (e: Estado, dt: number) => void; aliviar: () => void; destruir: () => void }

/** Lugar de um objeto em relação ao celular, no tamanho natural dele. `x` positivo aponta para o lado de fora da tela. */
type Lugar = { x: number; y: number; z: number; s: number; rx?: number; ry?: number; rz?: number; /** O que muda na tela estreita. */ estreito?: { x?: number; y?: number; s?: number } }
/** Meia largura de cada objeto, em unidades dele, para nenhum sair pela borda da tela. */
type Ator = { no: Object3D; fase: number; meia: number; lugares: Partial<Record<number, Lugar | ((e: Estado) => Lugar)>>; vida?: (e: Estado, dt: number, tempo: number) => void }

const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (t: number) => t * t * (3 - 2 * t)
/** Mola simples: vai até o alvo e passa um pouco do ponto. */
function mola(valor: number, forca = 170, freio = 15) {
  const m = { valor, vel: 0, ir(alvo: number, dt: number, parado: boolean) { if (parado) { m.valor = alvo; m.vel = 0; return alvo } const passos = 2, h = dt / passos; for (let i = 0; i < passos; i++) { m.vel += ((alvo - m.valor) * forca - m.vel * freio) * h; m.valor += m.vel * h } return m.valor } }
  return m
}

export function criarMundo(caixa: HTMLElement): Mundo {
  // Sem placa de vídeo o navegador desenharia tudo no processador, e a rolagem travaria: melhor ficar só com o celular.
  const tela = document.createElement('canvas')
  const context = tela.getContext('webgl2', { alpha: true, antialias: true, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  if (!context) throw new Error('sem placa de vídeo')
  const render = new WebGLRenderer({ canvas: tela, context, alpha: true, antialias: true })
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  render.toneMapping = NeutralToneMapping
  render.toneMappingExposure = 1.08
  render.domElement.className = 'block size-full'
  caixa.append(render.domElement)

  const cena = new Scene(), camera = new PerspectiveCamera(40, 1, 20, 5000)
  const pm = new PMREMGenerator(render), sala = pm.fromScene(new RoomEnvironment(), 0.05)
  cena.environment = sala.texture
  cena.environmentIntensity = 0.62
  const luz = new DirectionalLight('#fff6e6', 2.5)
  luz.position.set(-0.55, 1, 0.9)
  cena.add(luz, new AmbientLight('#ffffff', 0.35))

  // Um celular invisível no mesmo lugar do de verdade: é ele que esconde o que passa por trás.
  const r = 50, l = LARGURA / 2, a = ALTURA / 2, contorno = new Shape()
  contorno.moveTo(-l + r, -a); contorno.lineTo(l - r, -a); contorno.absarc(l - r, -a + r, r, -Math.PI / 2, 0); contorno.lineTo(l, a - r); contorno.absarc(l - r, a - r, r, 0, Math.PI / 2); contorno.lineTo(-l + r, a); contorno.absarc(-l + r, a - r, r, Math.PI / 2, Math.PI); contorno.lineTo(-l, -a + r); contorno.absarc(-l + r, -a + r, r, Math.PI, Math.PI * 1.5)
  const forma = new ExtrudeGeometry(contorno, { depth: 24, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -12)
  const vazio = new MeshBasicMaterial({ colorWrite: false })
  const sombras = [0, 1].map(() => { const x = new Mesh(forma, vazio); x.renderOrder = -10; cena.add(x); return x })
  const posicionar = (x: Object3D, q: Pose) => { x.position.set(q.x, -q.y, q.z); x.rotation.set((-q.rx * Math.PI) / 180, (q.ry * Math.PI) / 180, (-q.rz * Math.PI) / 180); x.scale.setScalar(q.s) }

  const atores: Ator[] = []
  const novo = (no: Object3D, lugares: Ator['lugares'], vida?: Ator['vida'], meia = 1.15) => { const g = new Group(); g.add(no); g.visible = false; cena.add(g); atores.push({ no: g, fase: atores.length * 1.7, lugares, vida, meia }); return g }

  // Na última etapa, os três objetos giram em volta do celular e o da marca escolhida vem para a frente.
  const giro = mola(0, 60, 13)
  const roda = (k: number, s: number, rx: number) => (): Lugar => { const g = ((k * 120) / 180) * Math.PI - giro.valor, f = (Math.cos(g) + 1) / 2; return { x: Math.sin(g) * 235 + 26 * f, y: mistura(130, -176, f), z: Math.cos(g) * 200, s: s * mistura(0.62, 1, f), rx, ry: g * 0.6 } }

  // Lanche -------------------------------------------------------------------
  const lanche = burger(), solto = mola(0, 90, 13), extras = { bacon: 1, ovo: 1 }
  let salto = 9
  novo(lanche, { 0: { x: -168, y: -196, z: 190, s: 92, rx: 0.3 }, 1: { x: 206, y: -96, z: 150, s: 98, rx: 0.26, estreito: { x: 158, y: 142, s: 88 } }, 7: roda(0, 92, 0.32) }, (e, dt) => {
    const montando = e.etapa === 1
    solto.ir(montando && e.n < 2 ? 1 : montando && e.n < 6 ? 0.42 : 0, dt, e.parado)
    const quer = { bacon: !montando || e.n >= 3 ? 1 : 0, ovo: !montando || e.n >= 4 ? 1 : 0 }
    let levanta = 0
    for (const k of ['bacon', 'ovo'] as const) { extras[k] = e.parado ? quer[k] : limitar(extras[k] + Math.sign(quer[k] - extras[k]) * dt * 2.1); levanta = Math.max(levanta, Math.sin(Math.PI * extras[k])) }
    for (const [i, c] of lanche.camadas.entries()) {
      const vem = c.nome === 'bacon' ? extras.bacon : c.nome === 'ovo' ? extras.ovo : 1, q = suave(vem)
      c.no.position.set((1 - q) * 2.2, c.y + solto.valor * (i - 3) * 0.34 + (1 - q) * 1.1 + (c.nome === 'topo' ? levanta * 0.9 - (2 - extras.bacon - extras.ovo) * 0.05 : 0), 0)
      c.no.scale.setScalar(Math.max(0.001, limitar(q * 1.6)))
    }
    if (montando && e.n >= 6 && e.ha < 0.05) salto = 0
    salto += dt
    const u = limitar(salto / 0.75)
    lanche.position.y = e.parado ? 0 : Math.sin(Math.PI * u) * 0.9
    lanche.rotation.y = e.parado ? 0 : suave(u) * Math.PI * 2
  })
  novo(fritas(), { 0: { x: 208, y: 168, z: -70, s: 92, rx: 0.14, ry: -0.35, rz: -0.24 } })
  novo(copo(), { 0: { x: 196, y: -176, z: 110, s: 86, rx: 0.2, rz: -0.16 } })
  novo(camiseta(), { 0: { x: -196, y: 196, z: -90, s: 92, ry: 0.42, rz: 0.16 }, 7: roda(2, 88, 0.02) })
  novo(prato(), { 7: roda(1, 88, 0.72) })

  // Desconto -----------------------------------------------------------------
  const carimbo = mola(0, 210, 13)
  const ticket = cupom()
  novo(ticket, { 2: { x: 168, y: 218, z: 120, s: 78, ry: -0.3, rz: 0.16 } }, (e, dt) => { const v = carimbo.ir(e.etapa === 2 && e.n >= 13 ? 1 : 0, dt, e.parado); ticket.scale.setScalar(0.8 + v * 0.35); ticket.rotation.set(0, e.parado ? 0 : v * Math.PI * 2, 0) }, 1.5)
  for (const [i, [x, y, z, s]] of ([[214, -34, 90, 30], [236, -196, 40, 38], [-182, -150, 150, 33], [-196, 118, -60, 28], [150, -262, 170, 26]] as const).entries()) {
    const m = moeda(), sai = mola(0, 120 - i * 9, 10.5)
    novo(m, { 2: { x, y, z, s } }, (e, dt, tempo) => { const v = sai.ir(e.etapa === 2 && e.n >= 13 ? 1 : 0, dt, e.parado); m.scale.setScalar(Math.max(0.001, v)); m.position.set((-x / s) * (1 - v), (-y / s) * (1 - v), 0); m.rotation.y = e.parado ? 0.4 : tempo * 1.5 + i })
  }

  // WhatsApp -----------------------------------------------------------------
  for (const [i, [x, y, z, s, quando]] of ([[206, 126, 170, 78, 3], [-184, 214, -40, 44, 4], [198, -168, 60, 50, 5]] as const).entries()) {
    const b = balao(), sai = mola(0, 150, 11.5)
    novo(b, { 3: { x, y, z, s, ry: i === 1 ? 0.4 : -0.35, rz: i === 1 ? -0.12 : 0.1 } }, (e, dt) => { const v = sai.ir(e.etapa === 3 && e.n >= quando ? 1 : 0, dt, e.parado); b.scale.setScalar(Math.max(0.001, v)); b.position.set((-x / s) * (1 - v), ((-240 - y) / s) * (1 - v), 0); b.rotation.z = (1 - v) * 1.4 })
  }

  // A comanda voa do celular do cliente para o da loja, e o sino toca quando ela chega.
  const papel = comanda()
  papel.visible = false
  cena.add(papel)
  const campainha = sino()
  novo(campainha, { 4: { x: -146, y: -226, z: 200, s: 66, rx: 0.32 } }, (e) => {
    const tocou = e.etapa === 4 && e.n >= 1 && !e.parado, t = tocou ? (e.n === 1 ? e.ha : 9) : 9, treme = Math.exp(-t * 2.6)
    campainha.cupula.rotation.set(Math.sin(t * 46) * 0.09 * treme, 0, Math.cos(t * 39) * 0.11 * treme)
    campainha.botao.position.y = 0.52 - (t < 0.16 ? 0.1 : 0)
    campainha.ondas.forEach((o, i) => { const u = (t - i * 0.22) / 0.95; const vale = u > 0 && u < 1; o.visible = vale; if (vale) { o.scale.setScalar(1 + u * 1.7); o.material.opacity = (1 - u) * 0.7 } })
  })

  const panela = frigideira()
  novo(panela, { 5: { x: 128, y: -224, z: 210, s: 74, rx: 0.52, ry: 0.25, estreito: { x: 96, y: -236 } } }, (e, _, tempo) => {
    const c = (tempo % 1.9) / 0.85, u = e.etapa === 5 && e.n >= 2 && !e.parado ? limitar(c) : 1
    panela.carne.position.set(0, 0.12 + Math.sin(Math.PI * u) * 2.1, 0)
    panela.carne.rotation.x = suave(u) * Math.PI * 2 + (u < 1 ? 0 : 0)
    panela.rotation.z = e.parado ? 0 : u < 0.22 ? Math.sin((u / 0.22) * Math.PI) * 0.16 : 0
  })

  // Entrega: a moto dá a volta no celular e para no endereço ---------------------
  const pista = new Group(), scooter = moto(), alvo = pino(), RAIO = 246
  const tracos = new InstancedMesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: '#ffffff' }), 40), aux = new No()
  for (let i = 0; i < 40; i++) { const g = (i / 40) * Math.PI * 2; aux.position.set(Math.cos(g) * RAIO, 0, Math.sin(g) * RAIO * 0.92); aux.rotation.y = -g; aux.scale.set(3.4, 1.4, 11); aux.updateMatrix(); tracos.setMatrixAt(i, aux.matrix) }
  scooter.scale.setScalar(60); alvo.scale.setScalar(44)
  // Sai pela frente, some atrás do celular e termina ao lado do cliente.
  const INICIO = Math.PI * 2.8, FIM = Math.PI * 0.2
  pista.add(tracos, scooter, alvo); pista.visible = false
  cena.add(pista)
  const papeizinhos = confete(['#ffd23f', '#e23a26', '#1f3fbf', '#ffffff', '#16a765', '#ffa9bf'])
  cena.add(papeizinhos)
  let andou = 0, festa = false, anterior = 0

  let L = 0, A = 0, tempo = 0
  const lugar = { x: 0, y: 0, z: 0, s: 0, rx: 0, ry: 0, rz: 0 }
  const ler = (q: Lugar | ((e: Estado) => Lugar) | undefined, e: Estado): Lugar | undefined => { const v = typeof q === 'function' ? q(e) : q; return v && !e.m.largo ? { ...v, ...v.estreito } : v }

  function quadro(e: Estado, dt: number) {
    const { m } = e
    if (m.L !== L || m.A !== A) {
      L = m.L; A = m.A
      render.setSize(L, A, false)
      camera.fov = (2 * Math.atan(A / 2 / PERSPECTIVA) * 180) / Math.PI
      camera.aspect = L / A; camera.position.z = PERSPECTIVA; camera.updateProjectionMatrix()
    }
    if (!e.parado) tempo += dt
    posicionar(sombras[0], e.fone); posicionar(sombras[1], e.acompanhante)
    sombras[1].visible = e.acompanhante.v > 0.01
    const { i, t } = trecho(e.p), k = Math.min(ULTIMA, i + 1), ladoA = ETAPAS[i].lado, ladoB = ETAPAS[k].lado, esc = e.fone.s
    giro.ir((e.marca * Math.PI * 2) / 3, dt, e.parado)
    const dentro = m.largo ? 1 : 0.86

    for (const x of atores) {
      const de = ler(x.lugares[i], e), para = i === k ? de : ler(x.lugares[k], e)
      if (!de && !para) { x.no.visible = false; continue }
      const u = de && para ? t : de ? limitar(t * 1.5) : limitar(t * 1.6 - 0.6)
      const some = { ...(de ?? para!), s: 0 }
      some.y += de ? -330 : 330
      const p = de ?? some, q = para ?? some
      // O celular troca de lado, e o objeto que continua em cena atravessa pela frente dele.
      for (const c of ['x', 'y', 'z', 's', 'rx', 'ry', 'rz'] as const) lugar[c] = mistura((p[c] ?? 0) * (c === 'x' || c === 'ry' || c === 'rz' ? ladoA : 1), (q[c] ?? 0) * (c === 'x' || c === 'ry' || c === 'rz' ? ladoB : 1), u)
      const balanca = e.parado ? 0 : Math.sin(tempo * 1.15 + x.fase), arco = de && para && i !== k ? Math.sin(Math.PI * t) : 0
      x.no.visible = lugar.s > 0.5
      x.no.position.set(e.fone.x + lugar.x * esc * dentro + e.ponteiro[0] * (14 + lugar.z * 0.09), -e.fone.y + (lugar.y + balanca * 8 + arco * 60) * esc + e.ponteiro[1] * (10 + lugar.z * 0.06), lugar.z * esc + arco * 120)
      x.no.rotation.set(lugar.rx + balanca * 0.05, lugar.ry + (e.parado ? 0 : Math.sin(tempo * 0.7 + x.fase) * 0.16) + arco * 2.2, lugar.rz + (e.parado ? 0 : Math.cos(tempo * 0.9 + x.fase) * 0.05))
      x.no.scale.setScalar(Math.max(0.001, lugar.s * esc * (m.largo ? 1 : 0.8)))
      const beira = (m.L / 2 - 8) * (1 - x.no.position.z / PERSPECTIVA) - x.meia * x.no.scale.x * (m.largo ? 1 : 0.62)
      x.no.position.x = limitar(x.no.position.x, -beira, beira)
      x.vida?.(e, dt, tempo)
    }

    // Comanda em voo, só no começo do aceite.
    const voo = e.etapa === 4 && e.n === 0 && !e.parado ? limitar(e.ha / 0.95) : 1
    papel.visible = voo < 1 && e.acompanhante.v > 0.4
    if (papel.visible) {
      const u = suave(voo), arco = Math.sin(Math.PI * u)
      papel.position.set(mistura(e.acompanhante.x, e.fone.x, u), mistura(-e.acompanhante.y, -e.fone.y + 60 * esc, u) + arco * 130 * esc, mistura(e.acompanhante.z + 30, 60, u) + arco * 260 * esc)
      papel.rotation.set(arco * 0.5, u * Math.PI * 2, arco * -0.4 * ETAPAS[4].lado)
      papel.scale.setScalar(Math.max(0.001, (0.35 + arco * 0.75) * 88 * esc))
    }

    const naPista = i === 6 ? 1 - limitar(t * 2) : k === 6 ? limitar(t * 2 - 1) : 0
    pista.visible = naPista > 0.01
    if (pista.visible) {
      const meta = e.etapa === 6 ? (e.n >= 4 || (e.n === 3) ? 1 : e.n === 2 ? limitar(e.ha / 3.1) : 0) : i === 6 ? 1 : 0
      andou = e.parado ? 1 : meta
      const g = mistura(INICIO, FIM, andou < 1 ? suave(andou) : 1), corre = andou > 0 && andou < 1
      pista.position.set(e.fone.x, -e.fone.y - 236 * esc, 0)
      pista.rotation.x = 0.16
      const larg = m.largo ? esc : Math.min(esc, (m.L * 0.62) / RAIO / 1.15)
      pista.scale.setScalar(Math.max(0.001, larg * suave(naPista)))
      scooter.position.set(Math.cos(g) * RAIO, 58 + (corre ? Math.abs(Math.sin(tempo * 17)) * 2.4 : 0), Math.sin(g) * RAIO * 0.92)
      scooter.rotation.set(corre ? 0.16 : 0, Math.atan2(Math.cos(g) * 0.92, Math.sin(g)) * mistura(1, 0.4, suave(limitar((andou - 0.85) / 0.15))), corre ? 0.05 : 0, 'YXZ')
      for (const w of scooter.rodas) w.rotation.z -= Math.abs(g - anterior) * (RAIO / 24)
      anterior = g
      alvo.position.set((e.acompanhante.x - e.fone.x) / larg + (m.largo ? 62 : 6), (m.largo ? 74 : 168) + (e.parado ? 0 : Math.abs(Math.sin(tempo * 2.4)) * 14), 40)
    }
    const entregue = e.etapa === 6 && e.n >= 4 && !e.parado
    if (entregue && !festa) papeizinhos.lancar(e.acompanhante.x, -e.acompanhante.y + 120 * esc, Math.max(0.7, esc))
    festa = entregue
    papeizinhos.mover(e.etapa === 6 ? dt : dt * 3)
    render.render(cena, camera)
  }

  return {
    quadro,
    /** Menos pontos por quadro, para aparelhos mais lentos. */
    aliviar() { render.setPixelRatio(0.8); L = 0 },
    destruir() {
      cena.traverse((x) => { const malha = x as Mesh; if (malha.geometry) { malha.geometry.dispose(); for (const mat of [malha.material].flat()) { (mat as { map?: { dispose(): void } }).map?.dispose(); mat.dispose() } } })
      sala.dispose(); pm.dispose(); render.dispose(); render.domElement.remove()
    },
  }
}
