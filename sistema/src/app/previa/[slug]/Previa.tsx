'use client'
import { useEffect, useState } from 'react'
import { Tematico } from '@/components/vitrine/Tematico'
import { Vitrine } from '@/components/vitrine/Vitrine'
import type { DadosVitrine, LojaPublica } from '@/lib/tipos'

/** Vitrine de verdade, com os dados que a tela de aparência manda enquanto a pessoa edita. */
export function Previa({ dados }: { dados: DadosVitrine }) {
  const [mudancas, setMudancas] = useState<Partial<LojaPublica>>({})
  useEffect(() => {
    const ouvir = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.tipo === 'aparencia') setMudancas(e.data.loja) }
    addEventListener('message', ouvir)
    parent.postMessage({ tipo: 'previa-pronta' }, location.origin)
    return () => removeEventListener('message', ouvir)
  }, [])
  const loja = { ...dados.loja, ...mudancas }
  return <Tematico tema={loja.tema}><Vitrine dados={{ ...dados, loja }} conta={null} previa /></Tematico>
}
