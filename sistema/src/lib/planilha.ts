import { centavos } from './dinheiro'
import { semAcento } from './texto'

export type LinhaProduto = { categoria: string; nome: string; descricao: string; preco: number; estoque: number | null; variacao: Record<string, string> | null }
export type ResultadoPlanilha = { linhas: LinhaProduto[]; erros: { linha: number; texto: string }[] }

export const MODELO_CSV = '\ufeffcategoria;nome;descricao;preco;estoque;tamanho;cor\r\nLanches;X-Salada;Pão, carne, queijo e salada;28,00;;;\r\nCamisetas;Camiseta básica;Algodão;69,90;10;M;Preto\r\nCamisetas;Camiseta básica;Algodão;69,90;4;G;Preto\r\n'

/** Aceita ponto e vírgula, vírgula ou tabulação, com aspas. */
export function lerTabela(texto: string): string[][] {
  const t = texto.replace(/^\ufeff/, '')
  const cab = t.split(/\r?\n/, 1)[0]
  const sep = ['\t', ';', ','].sort((a, b) => cab.split(b).length - cab.split(a).length)[0]
  const linhas: string[][] = [[]]
  let campo = ''
  let aspas = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (aspas) {
      if (c !== '"') campo += c
      else if (t[i + 1] === '"') { campo += '"'; i++ }
      else aspas = false
    } else if (c === '"' && !campo) aspas = true
    else if (c === sep) { linhas.at(-1)!.push(campo.trim()); campo = '' }
    else if (c === '\n') { linhas.at(-1)!.push(campo.trim()); campo = ''; linhas.push([]) }
    else if (c !== '\r') campo += c
  }
  linhas.at(-1)!.push(campo.trim())
  return linhas
}

export function lerProdutos(texto: string): ResultadoPlanilha {
  const [cab, ...resto] = lerTabela(texto)
  const col = cab.map(semAcento)
  const erros: ResultadoPlanilha['erros'] = []
  const faltam = ['categoria', 'nome', 'preco'].filter((c) => !col.includes(c))
  if (faltam.length) return { linhas: [], erros: [{ linha: 1, texto: `Faltam as colunas: ${faltam.join(', ')}.` }] }
  const linhas: LinhaProduto[] = []
  resto.forEach((campos, n) => {
    if (campos.every((c) => !c)) return
    const v = (nome: string) => campos[col.indexOf(nome)] ?? ''
    const preco = centavos(v('preco'))
    const problemas = [
      !v('categoria') && 'categoria vazia', !v('nome') && 'nome vazio',
      preco == null && `preço inválido "${v('preco')}"`,
      v('estoque') && !/^\d+$/.test(v('estoque')) && `estoque inválido "${v('estoque')}"`,
    ].filter(Boolean)
    if (problemas.length) return void erros.push({ linha: n + 2, texto: problemas.join('; ') })
    const variacao: Record<string, string> = {}
    if (v('tamanho')) variacao.Tamanho = v('tamanho')
    if (v('cor')) variacao.Cor = v('cor')
    linhas.push({ categoria: v('categoria'), nome: v('nome'), descricao: v('descricao'), preco: preco!, estoque: v('estoque') ? Number(v('estoque')) : null, variacao: Object.keys(variacao).length ? variacao : null })
  })
  return { linhas, erros }
}
