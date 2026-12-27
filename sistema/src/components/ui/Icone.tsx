const D = {
  fechar: 'M6 6l12 12M18 6L6 18', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', voltar: 'M15 5l-7 7 7 7', avancar: 'M9 5l7 7-7 7',
  busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4', sacola: 'M5 8h14l-1 12H6L5 8ZM9 8V7a3 3 0 0 1 6 0v1', certo: 'M5 13l4 4L19 7',
  lixo: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2', moto: 'M5.5 19a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18.5 19a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8 16.5h5l3-6h-4M14 6h2.5l2 8M3 10h6l2 4',
  loja: 'M4 10v10h16V10M3 10l2-6h14l2 6c0 3-4 3-4.5 0-.5 3-4.5 3-4.5 0-.5 3-4.5 3-4.5 0C7 13 3 13 3 10ZM10 20v-5h4v5', mapa: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1', som: 'M5 9v6h4l5 4V5L9 9H5ZM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11', mudo: 'M5 9v6h4l5 4V5L9 9H5ZM17 10l4 4M21 10l-4 4', imprimir: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
  usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.5-7 8-7s8 3 8 7', alerta: 'M12 4l9 16H3L12 4ZM12 10v4M12 17v.5', presente: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-4 0-5-4-2.5-4S12 7 12 7Zm0 0c4 0 5-4 2.5-4S12 7 12 7Z',
  cupom: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7ZM14 7v10', editar: 'M4 20l1-4L16 5l3 3L8 19l-4 1Z', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', telefone: 'M6 3h4l1 5-2 1c1 3 3 5 6 6l1-2 5 1v4c0 1-1 2-2 2C11 20 4 13 4 5c0-1 1-2 2-2Z',
  grafico: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', lista: 'M5 6h14M5 12h14M5 18h9', pincel: 'M14 4l6 6-8 8H6v-6l8-8Z', ajustes: 'M4 7h9M17 7h3M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM4 17h3M11 17h9M9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', historico: 'M4 12a8 8 0 1 1 3 6M4 19v-5h5M12 8v4l3 2', pausa: 'M9 6v12M15 6v12', tocar: 'M8 5l11 7-11 7V5Z', sair: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
} as const
export type NomeIcone = keyof typeof D
export function Icone({ nome, tam = 20 }: { nome: NomeIcone; tam?: number }) {
  return <svg aria-hidden width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={D[nome]} /></svg>
}
export const IconeWhatsapp = ({ tam = 22 }: { tam?: number }) => (
  <svg aria-hidden width={tam} height={tam} viewBox="0 0 24 24" fill="currentColor" className="shrink-0"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.3 15.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 0 1 12 3.8ZM8.4 7.5c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.2 2.4 1 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.3.2-.7.2-1.3.2-1.4l-.5-.3-1.9-.9c-.3-.1-.5-.1-.7.1l-.8 1.1c-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.8-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.5-.5.3-.5v-.5l-.9-2c-.2-.5-.5-.4-.7-.4h-.7Z" /></svg>
)
