# Plano de construção

Projeto aprovado em 27/12/2026: [projeto-whitelabel.md](../projeto-whitelabel.md). O dono pediu todas as etapas de uma vez, sem revisão intermediária.

## Decisões técnicas

- Código em `sistema/`. Next.js 16 (App Router), React 19, Tailwind 4, Motion, Postgres.
- **Nome provisório:** Balcão (`NEXT_PUBLIC_NOME_SISTEMA`).
- **Banco local:** PGlite (Postgres embutido) em `sistema/.dados`, criado e preenchido sozinho na primeira abertura. Com `DATABASE_URL`, usa o Postgres do Supabase com as mesmas migrações.
- **Separação entre lojas:** esquema `app`, fora da API pública do Supabase. O código da loja roda com o papel `app_loja` e segurança por linha (`app.loja_id`). Chaves estrangeiras compostas com `loja_id`.
- **Login próprio** (senha com scrypt, sessão em cookie), em vez do Supabase Auth: funciona igual local e publicado. Recuperação de senha por link gerado no painel; e-mail automático depende de um serviço de envio.
- **Fotos no banco**, reduzidas para WebP e servidas com cache longo.
- **Tempo real por consulta a cada 5 segundos.**
- **Dinheiro em centavos.** `lib/calculo.ts` é a única fonte de preços, usada na tela e no servidor.
- **Expiração de pedidos e suspensão por atraso** são avaliadas na leitura, sem tarefa agendada.

## Mapa

| Pasta | Responsabilidade |
|---|---|
| `migracoes/` | Estrutura do banco |
| `src/lib/` | Regras de negócio, sem interface |
| `src/lib/demo/` | Lojas de demonstração e ilustrações |
| `src/app/[loja]/` | Vitrine, acompanhamento, conta, políticas |
| `src/app/painel/[slug]/` | Painel do lojista |
| `src/app/admin/` | Painel do dono do sistema |
| `src/app/entrega/[token]/` | Link do entregador |
| `testes/` | Regras, isolamento entre lojas, pedido completo |

## Casos que os testes precisam cobrir

1. Loja A não lê nem altera nada da loja B, em toda tabela com `loja_id`.
2. Dois pedidos disputando a última peça: só um passa.
3. Toque duplo em confirmar gera um pedido só.
4. Preço muda entre a sacola e a confirmação: o cliente é avisado.
5. Loja que fecha depois da meia-noite aparece aberta à 1h.
6. Cupom sem soma: vale o melhor para o cliente.
7. Total do WhatsApp igual ao total gravado.
