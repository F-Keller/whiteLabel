# Projeto: sistema de pedidos whitelabel para lojas

Data: 27/12/2026
Situação: aprovado em 27/12/2026

Itens marcados com **[proposta]** são escolhas minhas, que você ainda não confirmou. Corrija o que quiser.

## 1. Objetivo

Um único sistema, vendido para várias lojas (restaurantes, lancherias, roupas). Cada loja tem marca, link, produtos e regras próprias. O cliente final monta o pedido no celular e o envia ao WhatsApp do lojista. O lojista divulga o link nas redes sociais.

**O projeto dá certo se:**
- uma loja nova entra no ar só com configuração, sem programar;
- o cliente faz o pedido sem precisar de ajuda e sem criar conta;
- nenhum pedido se perde, mesmo que o cliente não envie a mensagem;
- o link tem a cara da loja, inclusive na prévia do WhatsApp e do Instagram.

**O projeto falha se:**
- uma loja conseguir ver dados de outra;
- o total do WhatsApp for diferente do total do painel;
- o lojista precisar de você para trocar um preço.

## 2. Fora do escopo

- Cobrança dentro do sistema: nenhum dinheiro passa por ele.
- Confirmação automática de Pix.
- Nota fiscal: é responsabilidade do lojista e não fará parte do produto.
- Mensagens automáticas pelo WhatsApp. O único uso é o cliente enviar o pedido, do próprio número, para o lojista.
- Rastreamento do entregador no mapa, escala e pagamento de entregadores.
- iFood, cálculo automático de frete, fidelidade, pedido na mesa e filiais.

## 3. Link de cada loja

| Opção | Exemplo | Vantagem | Limite |
|---|---|---|---|
| A. Link geral com o nome da loja | `SEUSISTEMA.vercel.app/burger-do-ze` | Sai na hora, automático, sem comprar domínio | Mostra "vercel.app" |
| B. Um endereço da Vercel por loja | `burger-do-ze.vercel.app` | Parece exclusivo da loja | Feito à mão, depende de o nome estar livre e precisa ser testado na sua conta |
| C. Subdomínio do seu domínio | `burger-do-ze.SEUSISTEMA.com.br` | Mais profissional e automático | Exige comprar um domínio |

**Escolha:** começar com A e ativar C quando você comprar o domínio. O sistema já nasce entendendo os dois formatos. O link A continua funcionando e redireciona para o C, porque o lojista já o terá publicado nas redes.

Também avaliei publicar uma cópia do sistema para cada loja. Descartei: toda correção teria de ser repetida loja por loja.

**Regras do link**
- O nome é escolhido na criação da loja, só com letras, números e hífen, e não se repete.
- Se o nome mudar, o link antigo redireciona para o novo.
- Nomes usados pelo sistema (`admin`, `painel`, `api`, `entrar`) são reservados.
- A prévia ao compartilhar mostra logo, nome e descrição da loja, nunca a marca do sistema.
- O painel oferece "copiar link" e QR Code para imprimir.

## 4. Quem usa

| Perfil | O que faz |
|---|---|
| **Você** | Cria, suspende e acompanha lojas; controla planos e vencimentos |
| **Dono da loja** | Controla tudo da própria loja, inclusive a equipe |
| **Atendente** | Vê e atualiza pedidos, pausa a loja e marca item como esgotado; não altera preços nem regras |
| **Entregador** | Abre o link de uma entrega, sem login, e atualiza o status por botões |
| **Cliente** | Compra sem conta; se quiser, cria uma para guardar endereços e histórico |

- Entrada por e-mail e senha, com recuperação de senha. **[proposta]**
- Cada loja vê apenas os clientes que compraram nela.
- Quando você acessa uma loja para dar suporte, o acesso fica registrado.

## 5. Vitrine

- Capa, logo, situação (aberta ou fechada), prazo e pedido mínimo no topo.
- Categorias fixas ao rolar, busca, destaques e promoções.
- Produto abre em painel deslizante, com foto, opções e observação.
- Sacola sempre visível com quantidade e total.
- Loja fechada: o cliente navega, vê quando ela abre e não consegue finalizar. A loja pode permitir pedidos fora do horário, útil para roupas.

**Personalização:** logo, capa, banners, cores, fonte (lista selecionada), estilo dos cartões e textos. O sistema corrige combinações de cores ilegíveis.

**Modelos prontos:** lancheria, restaurante e moda. Cada um já traz visual, categorias de exemplo e vocabulário ("Cardápio" ou "Catálogo").

**Animações:** item indo para a sacola, painéis deslizantes, total mudando suavemente e confirmação do pedido. São curtas, não atrasam o toque e respeitam a opção "reduzir movimento" do celular.

## 6. Produtos

Um só cadastro atende comida e roupa:

- **Variações:** escolhas que definem o item, como tamanho e cor. Cada combinação pode ter preço e estoque próprios.
- **Adicionais:** grupos com mínimo e máximo, como "escolha até 3 molhos", com preço opcional.
- **Observação:** texto livre, que a loja pode desligar.
- **Estoque:** opcional por produto. É reservado ao criar o pedido e devolvido se ele for cancelado.
- **Esgotado:** botão de um toque.
- **Importação por planilha:** modelo pronto, com aviso das linhas com erro antes de gravar.
- **Fotos:** reduzidas automaticamente no envio.

## 7. Pedido

1. **Sacola:** revisa itens e aplica cupom.
2. **Recebimento:** entrega ou retirada na loja.
3. **Dados:** nome e telefone. Na entrega, também CEP, rua, número, complemento, bairro, cidade e referência. O CEP preenche o endereço; se a consulta falhar, o cliente digita.
4. **Pagamento:** escolhe uma forma disponível.
5. **Revisão:** vê o total e confirma.
6. **Confirmação:** recebe o código e o botão "Enviar pedido no WhatsApp".

**Regras**
- O pedido é gravado **antes** de abrir o WhatsApp.
- Preço, desconto e entrega são recalculados no servidor. Se algo mudou, o cliente vê a diferença antes de confirmar.
- O pedido guarda nomes e preços daquele momento; mudanças futuras não o alteram.
- Tocar duas vezes em confirmar não duplica o pedido.
- O sistema não pede CPF. **[proposta]**

**Mensagem enviada**

```
*Pedido #A7K2 - Burger do Zé*

2x X-Salada (+ bacon)      R$ 56,00
   Obs.: sem cebola

Cupom BEMVINDO10          -R$ 5,60
Entrega                    R$ 7,00
*Total: R$ 57,40*

Pagamento: dinheiro, troco para R$ 100,00
Entrega: Rua das Flores, 120, Centro
Cliente: Ana, (51) 90000-0000

Acompanhar: [link do pedido]
```

O cliente pode editar a mensagem antes de enviar. Por isso, **o pedido do painel é o que vale**, e o código serve para conferir. Pedidos muito longos levam um resumo e o link.

**Status por botões**

A comunicação sobre o andamento é feita por botões, sem mensagens. O painel destaca sempre o próximo passo, para resolver com um toque.

| Botão | Quem toca | O que o cliente vê |
|---|---|---|
| (automático) | Sistema | Pedido recebido |
| Aceitar | Loja | Pedido aceito, com o prazo |
| Preparando | Loja | Em preparo (moda: "Separando seu pedido") |
| Pronto para retirada | Loja | Pode vir buscar |
| Saiu para entrega | Loja ou entregador | Saiu para entrega |
| Entregue / Retirado | Loja ou entregador | Pedido concluído |
| Problema na entrega | Entregador | Nada muda; a loja recebe um alerta com o motivo |
| Recusar / Cancelar | Loja | Pedido cancelado, com o motivo |

- Pedido para retirada não mostra os botões de entrega, e vice-versa.
- Envio para outra cidade usa "Enviado", com campo opcional para o código de rastreio.
- Um toque errado pode ser desfeito pela loja. Toda mudança guarda horário e autor.
- O cliente acompanha por um link difícil de adivinhar, separado do código curto. A página se atualiza sozinha enquanto está aberta, mas o cliente não recebe notificação.

**Link do entregador** **[proposta]**

- A loja toca em "Copiar link da entrega" e o repassa ao entregador como preferir. Não há cadastro nem senha.
- A página mostra código, nome, telefone, endereço com botão para abrir o mapa, valor a receber, forma de pagamento e troco.
- Botões: "Saiu para entrega", "Entregue" e "Problema na entrega". Ao tocar em "Entregue", ele informa se recebeu o pagamento.
- O link dá acesso só àquele pedido, não permite alterar valores nem cancelar e para de funcionar quando o pedido termina. A loja pode invalidá-lo a qualquer momento.

**Pedido sem resposta:** expira e devolve o estoque. O prazo padrão é de 24 horas para comida e 72 horas para moda, por causa dos fins de semana, e cada loja pode ajustar. **[proposta]**

## 8. Pagamento

Tudo é pago na entrega, na loja ou por Pix direto ao lojista.

- **Formas:** dinheiro (com troco), cartão de débito, cartão de crédito e Pix. A loja liga e desliga cada uma, para entrega e para retirada.
- **Cartão:** passado na maquininha do lojista. O sistema só registra a escolha e as parcelas.
- **Pix opcional:** o lojista cadastra a própria chave. O sistema mostra QR Code e "copia e cola" com o valor certo e o código do pedido.
- **Confirmação do Pix:** o lojista confere no banco e marca como pago. O sistema avisa o cliente de que a confirmação é manual.
- **Cancelamento após o Pix:** a devolução é feita pelo lojista, fora do sistema. O painel lembra o lojista e registra que foi devolvido.
- **Privacidade:** o painel recomenda usar chave Pix aleatória, porque a chave fica visível ao cliente.
- **Segurança:** só o dono altera a chave, e a mudança fica no histórico.

## 9. Entrega

- Cobrança por bairro, por faixa de CEP ou valor único.
- Cada área tem taxa, prazo e pedido mínimo.
- Endereço fora da área: o sistema oferece retirada, se houver.
- Envio para outras cidades: valor por estado, por faixa de CEP ou "a combinar". Nesse último caso, o total mostra "+ envio a combinar".

## 10. Promoções, cupons e condições

| Tipo | Exemplo |
|---|---|
| Preço promocional | X-Salada de R$ 28 por R$ 24, às terças |
| Desconto por valor | 10% acima de R$ 100 |
| Cupom | BEMVINDO10, uma vez por telefone |
| Entrega grátis | Acima de R$ 80, só no Centro |
| Condição de pagamento | Acima de R$ 150, libera crédito em até 3x |

Toda regra aceita validade, dias e horários, valor mínimo e produtos ou categorias. Cupons também têm limite total e por cliente, identificado pelo telefone. Como o telefone não é verificado por SMS, quem informar outro número consegue repetir o cupom; o limite total protege a loja.

**Ordem do cálculo**
1. Preço promocional do item.
2. Desconto automático por valor.
3. Cupom.
4. Taxa ou entrega grátis.
5. Formas de pagamento, avaliadas pelo valor dos produtos já com desconto, sem a entrega.

- Se o cupom não puder ser somado, vale o que for melhor para o cliente, e a tela explica.
- O desconto nunca deixa o valor negativo.
- A vitrine incentiva: "Faltam R$ 20 para liberar 3x no cartão".
- O **simulador** mostra o resultado de uma sacola de teste antes de publicar a regra.

## 11. Painel do lojista

- **Pedidos:** lista em tempo real, som, impressão, pausa, botões de status e link do entregador.
- **Catálogo, promoções, cupons e entrega.**
- **Aparência:** prévia ao vivo no formato do celular.
- **Configurações:** horários, WhatsApp, pagamento, equipe e dados da empresa.
- **Relatórios:** vendas, ticket médio, mais vendidos e uso de cupons, por período.
- **Histórico:** quem mudou preços, regras e chave Pix.

**Limites**
- O som depende de o painel estar aberto e de um toque inicial em "Ativar som", exigência dos navegadores. O WhatsApp serve de reforço.
- A impressão usa a janela do navegador, em 58 ou 80 mm. Não há impressão automática.

## 12. Seu painel

- Criar loja a partir de um modelo, com link e convite ao dono.
- Criar **loja de demonstração** com logo e cores de um possível cliente, para mostrar na venda.
- Planos, período de teste e vencimento. Você registra o pagamento manualmente.
- Atraso: aviso ao lojista, tolerância de 5 dias e suspensão. **[proposta]**
- Loja suspensa: a vitrine mostra "temporariamente indisponível" e o painel fica só para leitura. Nada é apagado.

## 13. Segurança e exigências legais

- Separação entre lojas garantida no próprio banco de dados, não só nas telas, com testes automáticos que tentam ler e alterar dados de outra loja.
- Limite de pedidos por telefone e por conexão; o lojista pode bloquear telefones.
- Rodapé da loja com nome empresarial, CNPJ, endereço e contato.
- Política de privacidade, regras de troca e informação sobre os 7 dias de arrependimento.
- Pedido de exclusão de dados do cliente (LGPD).
- Os textos legais virão como modelo e devem ser revisados por um advogado.

## 14. Tecnologia e custos

- **Next.js na Vercel:** um único projeto para todas as lojas.
- **Supabase:** banco de dados.

**Mudanças feitas na construção.** O projeto previa usar também os logins, as fotos e a atualização em tempo real do Supabase. O sistema ficou assim:

| Parte | Como ficou | Motivo |
|---|---|---|
| Login | Próprio, com senha criptografada. A senha é criada ou trocada por um link gerado no painel, sem e-mail automático | Funciona sem contratar um serviço de e-mail |
| Fotos | Reduzidas e guardadas no próprio banco | Um serviço a menos. Se as fotos passarem de alguns GB, vale mudar para um serviço de arquivos |
| Pedido novo no painel | O painel consulta a cada 5 segundos, e a página do cliente, a cada 8 | Mais simples e estável |
| Vencimento de pedidos e mensalidades | Conferido quando alguém abre a página | Dispensa tarefa agendada |

| Serviço | Desenvolvimento | Com clientes pagantes |
|---|---|---|
| Vercel | Grátis | Pro, a partir de US$ 20/mês |
| Supabase | Grátis | Pro, a partir de US$ 25/mês |
| Domínio próprio | Não precisa | Taxa anual |

O plano grátis da Vercel não permite uso comercial. O plano grátis do Supabase pausa após uma semana com pouca atividade. Os preços foram consultados em 27/12/2026 e podem mudar.

## 15. Etapas

**Situação em 27/12/2026:** as seis etapas estão construídas e funcionando no computador local. Faltam a publicação, que depende das suas contas (`docs/publicar.md`), a revisão jurídica dos textos e as duas lojas piloto.

| Etapa | Entrega | Pronta quando |
|---|---|---|
| 1. Base e vitrine | Lojas separadas, link, tema, catálogo e duas demonstrações (lancheria e moda) | As duas abrem no celular com visuais diferentes, e os testes de separação passam |
| 2. Pedido | Sacola, entrega, pagamento, Pix, código, WhatsApp e acompanhamento (cupons entram na etapa 4) | Um pedido completo chega ao WhatsApp com o mesmo total gravado |
| 3. Painel do lojista | Login, pedidos com som, botões de status, link do entregador, catálogo, entrega, horários, pagamento, aparência, equipe, impressão, histórico e conta opcional do cliente | Um lojista monta a loja sozinho |
| 4. Regras comerciais | Promoções, cupons, condições e simulador | Todos os exemplos da seção 10 calculam certo |
| 5. Seu painel | Criação de lojas, planos, suspensão e importação por planilha | Uma loja nova entra no ar sem programação |
| 6. Lançamento | Relatórios, textos legais, backup, alertas de erro e duas lojas piloto | As lojas piloto operam com pedidos reais |

Nas etapas 1 e 2, os dados das demonstrações são carregados por mim. Você já pode mostrar a vitrine ao fim da etapa 1 e o pedido completo ao fim da etapa 2.

## 16. O que falta você definir

- **Nome do sistema**, que aparece no link (`SEUSISTEMA.vercel.app`). Precisa estar livre na Vercel.
- **Seu WhatsApp para os testes**, a ser cadastrado na configuração, para receber os pedidos das lojas de demonstração. Só é necessário na etapa 2.
