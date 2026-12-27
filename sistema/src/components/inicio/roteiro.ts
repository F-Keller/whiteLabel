/** A página inicial conta um pedido só, numa sexta à noite: cada etapa tem hora, cor, lado do celular e texto. */
export type Etapa = {
  id: string
  hora?: string
  fundo: string
  /** Texto branco sobre fundo escuro. */
  escuro?: boolean
  /** Lado do celular na tela grande: 1 é direita, -1 é esquerda. */
  lado: 1 | -1
  /** De quem é o celular em cena. */
  dono: 'cliente' | 'loja' | 'entregador'
  titulo: string
  texto: string
}
export const ETAPAS: Etapa[] = [
  { id: 'inicio', fundo: '#1f3fbf', escuro: true, lado: 1, dono: 'cliente', titulo: 'Sua loja em um link, o pedido no seu WhatsApp', texto: 'Para lancherias, restaurantes e lojas de roupa. O cliente monta o pedido no celular e ele chega para você pronto para preparar.' },
  { id: 'pedido', hora: '19h02', fundo: '#ffd23f', lado: -1, dono: 'cliente', titulo: 'O cliente monta o pedido sozinho', texto: 'Ele abre o link da bio do Instagram ou do QR code na mesa, sem instalar nada. Escolhe os adicionais e vê o preço mudar na hora.' },
  { id: 'desconto', hora: '19h04', fundo: '#ffa9bf', lado: 1, dono: 'cliente', titulo: 'O desconto entra na conta certa', texto: 'Cupom, promoção do dia, entrega grátis, parcelamento só acima do valor que você decidir. Você cria a regra e o sistema soma.' },
  { id: 'whatsapp', hora: '19h05', fundo: '#7be3a4', lado: -1, dono: 'cliente', titulo: 'O pedido chega escrito no seu WhatsApp', texto: 'Itens, endereço, pagamento e total, tudo na mesma mensagem. Sem áudio para decifrar nem conta para refazer.' },
  { id: 'aceite', hora: '19h06', fundo: '#a9c5ff', lado: 1, dono: 'loja', titulo: 'Deu o sinal, você aceita com um toque', texto: 'O pedido também aparece no painel da loja. Você toca em Aceitar e o cliente vê a resposta no celular dele, na mesma hora.' },
  { id: 'preparo', hora: '19h12', fundo: '#ff8a4c', lado: -1, dono: 'loja', titulo: 'Você cozinha, o cliente acompanha', texto: 'Um botão para cada momento do preparo. Ninguém precisa parar a chapa para responder “já saiu?”.' },
  { id: 'entrega', hora: '19h41', fundo: '#8adcf5', lado: 1, dono: 'entregador', titulo: 'O entregador só precisa de um link', texto: 'Endereço, quanto receber e dois botões: saiu e entregue. Sem aplicativo e sem cadastro.' },
  { id: 'marcas', fundo: '#c8102e', escuro: true, lado: -1, dono: 'cliente', titulo: 'Agora, com a cara da sua loja', texto: 'Logo, cores, letras e formato do cardápio são seus. O cliente vê a sua marca do começo ao fim.' },
]
export const ULTIMA = ETAPAS.length - 1

export const MARCAS = [
  { id: 'lancheria', nome: 'Lancheria', loja: 'Burger do Zé', cor: '#c8102e' },
  { id: 'restaurante', nome: 'Restaurante', loja: 'Cozinha da Vila', cor: '#24573f' },
  { id: 'moda', nome: 'Loja de roupa', loja: 'Varal', cor: '#27408b' },
] as const

/** Posição de um celular: pixels a partir do centro da cena, ângulos em graus. */
export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number }
export const LARGURA = 300
export const ALTURA = 620
export const PERSPECTIVA = 1500

const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t

/** O celular fica parado na maior parte de cada etapa e só viaja no fim dela. */
const PARADA = 0.6
export function trecho(p: number) {
  const i = Math.min(ULTIMA, Math.max(0, Math.floor(p)))
  const t = i === ULTIMA ? 0 : suave(Math.min(1, Math.max(0, (p - i - PARADA) / (1 - PARADA))))
  return { i, t, ativa: t < 0.5 ? i : i + 1 }
}

export type Medidas = { L: number; A: number; largo: boolean; escalas: number[] }
/** `textos` é a altura do texto de cada etapa: na tela estreita ele fica embaixo e o aparelho usa o que sobra. */
export function medir(L: number, A: number, textos: number[]): Medidas {
  // A mesma conta do CSS, que inclui a barra de rolagem.
  const largo = matchMedia('(min-width: 1024px)').matches
  return { L, A, largo, escalas: ETAPAS.map((_, i) => (largo ? Math.min(1.06, (A - 120) / ALTURA, L / 1180) : Math.min(1.25, (L * 0.64) / LARGURA, Math.max(0.36, (A - topo(i) - (textos[i] ?? 220) - 76) / ALTURA)))) }
}
/** Onde o aparelho começa na tela estreita. Com etiqueta, ele desce um pouco para não cobrir o cabeçalho. */
const topo = (i: number) => (i > 0 && i < ULTIMA ? 84 : 66)
const temAcompanhante = (i: number) => i >= 4 && i <= 6
function parada(i: number, m: Medidas): Pose {
  const { lado } = ETAPAS[i]
  const dupla = temAcompanhante(i), s = m.escalas[i]
  if (!m.largo) return { x: dupla ? -m.L * 0.17 : 0, y: -m.A / 2 + topo(i) + (ALTURA / 2) * s, z: 0, rx: 5, ry: i === 0 ? -20 : dupla ? 14 : -13 * lado, rz: i === 0 ? 4 : 0, s }
  return { x: lado * Math.min(m.L * (dupla ? 0.15 : 0.215), dupla ? 230 : 330), y: 18, z: 0, rx: 5, ry: i === 0 ? -24 : -15 * lado, rz: i === 0 ? 5 : lado * 1.5, s }
}
/** Celular principal. Entre duas etapas ele recua, inclina e, quando muda de dono, dá a volta inteira. */
export function poseFone(p: number, m: Medidas): Pose {
  const { i, t } = trecho(p)
  const a = parada(i, m), b = parada(Math.min(ULTIMA, i + 1), m)
  const arco = Math.sin(Math.PI * t)
  const volta = i < ULTIMA && (ETAPAS[i].dono !== ETAPAS[i + 1].dono || i === 0) ? 360 * t : 0
  return {
    x: mistura(a.x, b.x, t), y: mistura(a.y, b.y, t) - arco * 10, z: -arco * 260,
    rx: mistura(a.rx, b.rx, t) + arco * 8, ry: mistura(a.ry, b.ry, t) + volta * (ETAPAS[i].lado || 1), rz: mistura(a.rz, b.rz, t) - arco * 7 * ETAPAS[i].lado, s: mistura(a.s, b.s, t),
  }
}
/** Celular do cliente, que entra em cena quando a loja assume: 0 é escondido, 1 é no lugar. */
export function poseAcompanhante(p: number, m: Medidas): Pose & { v: number } {
  const { i, t } = trecho(p)
  const de = temAcompanhante(i) ? 1 : 0, para = temAcompanhante(Math.min(ULTIMA, i + 1)) ? 1 : 0
  const v = mistura(de, para, t)
  const lado = mistura(ETAPAS[i].lado, ETAPAS[Math.min(ULTIMA, i + 1)].lado, t)
  const s = mistura(m.escalas[i], m.escalas[Math.min(ULTIMA, i + 1)], t)
  if (!m.largo) return { v, x: m.L * mistura(0.75, 0.265, v), y: -m.A / 2 + 108 + (ALTURA / 2) * s, z: -110, rx: 4, ry: -20 - (1 - v) * 60, rz: 3, s: s * 0.86 }
  return { v, x: lado * Math.min(m.L * 0.385, 556) + Math.sign(lado || 1) * (1 - v) * m.L * 0.35, y: 40 - Math.sin(Math.PI * t) * 60, z: -170, rx: 4, ry: -26 * lado - (1 - v) * 70 * lado, rz: 3 * lado, s: s * 0.84 }
}

const canais = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
export function cor(de: string, para: string, t: number) {
  const a = canais(de), b = canais(para)
  return `rgb(${a.map((v, k) => Math.round(mistura(v, b[k], t))).join(' ')})`
}
