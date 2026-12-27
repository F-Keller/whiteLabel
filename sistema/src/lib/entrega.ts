import { digitos, semAcento } from './texto'
import type { Area, Endereco } from './tipos'

const ORDEM = { bairro: 0, cep: 1, cidade: 2, uf: 3 }

/** A área mais específica vence: bairro, faixa de CEP, cidade e estado. */
export function acharArea(areas: Area[], e: Pick<Endereco, 'cep' | 'bairro' | 'cidade' | 'uf'>): Area | null {
  const cep = digitos(e.cep)
  const cidade = semAcento(e.cidade)
  const serve = (a: Area) => {
    if (a.tipo === 'bairro') return semAcento(a.cidade) === cidade && a.bairros.some((b) => semAcento(b) === semAcento(e.bairro))
    if (a.tipo === 'cep') return cep.length === 8 && cep >= digitos(a.cepIni) && cep <= digitos(a.cepFim)
    if (a.tipo === 'cidade') return !!cidade && semAcento(a.cidade) === cidade
    return a.ufs.includes(e.uf.toUpperCase())
  }
  return areas.filter((a) => a.ativa).sort((a, b) => ORDEM[a.tipo] - ORDEM[b.tipo]).find(serve) ?? null
}
