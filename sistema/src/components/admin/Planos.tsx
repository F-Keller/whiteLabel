'use client'
import { useState } from 'react'
import { salvarPlano } from '@/app/admin/acoes'
import { Aviso, Bloco, Campo, Dinheiro, Interruptor, useAcao } from '@/components/painel/campos'
import type { Plano } from '@/lib/admin'
import { reais } from '@/lib/dinheiro'

type F = { id: string | null; nome: string; preco: number | null; descricao: string; ativo: boolean }
const VAZIO: F = { id: null, nome: '', preco: null, descricao: '', ativo: true }
export function Planos({ planos }: { planos: Plano[] }) {
  const [f, setF] = useState<F>(VAZIO)
  const { indo, recado, executar } = useAcao()
  return (
    <div className="max-w-3xl"><h1 className="mb-1 text-3xl font-bold tracking-tight">Planos</h1><p className="mb-5 text-tinta2">Servem para você organizar os preços. Todas as lojas têm os mesmos recursos.</p>
      <ul className="mb-5 divide-y divide-linha overflow-hidden rounded-loja bg-papel">{planos.map((p) => <li key={p.id} className={`flex items-center gap-4 p-4 ${p.ativo ? '' : 'opacity-60'}`}><span className="mr-auto"><strong>{p.nome}</strong>{!p.ativo && ' (fora de venda)'}<span className="block text-sm text-tinta2">{p.descricao}</span></span><strong>{reais(p.preco)}</strong><button type="button" className="botao-linha" onClick={() => setF(p)}>Editar</button></li>)}{!planos.length && <li className="p-5 text-tinta2">Nenhum plano ainda.</li>}</ul>
      <Bloco titulo={f.id ? 'Editar plano' : 'Novo plano'}><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); executar(() => salvarPlano(f), 'Plano salvo', () => setF(VAZIO)) }}>
        <div className="grid gap-4 sm:grid-cols-2"><Campo rotulo="Nome"><input className="campo" required maxLength={40} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Campo><Campo rotulo="Preço por mês"><Dinheiro required valor={f.preco} aoMudar={(preco) => setF({ ...f, preco })} /></Campo></div>
        <Campo rotulo="Descrição"><input className="campo" maxLength={200} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} /></Campo>
        <Interruptor rotulo="À venda" ligado={f.ativo} aoMudar={(ativo) => setF({ ...f, ativo })} />
        <div className="flex flex-wrap items-center gap-2"><button className="botao-cheio" disabled={indo}>Salvar plano</button>{f.id && <button type="button" className="botao-linha" onClick={() => setF(VAZIO)}>Cancelar</button>}<Aviso recado={recado} /></div>
      </form></Bloco>
    </div>
  )
}
