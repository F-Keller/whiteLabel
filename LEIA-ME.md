# Balcão

Sistema de pedidos com a marca de cada loja. O nome é provisório.

## Abrir neste computador

O sistema abre em http://localhost:3000, só neste computador. Se estiver fechado, rode na pasta deste arquivo:

```powershell
.\.ferramentas\node\node.exe sistema\scripts\iniciar.mjs start 3000
```

| Endereço | O que é |
|---|---|
| http://localhost:3000 | Página para mostrar a quem vai comprar |
| http://localhost:3000/burger-do-ze | Lancheria de demonstração |
| http://localhost:3000/varal | Loja de roupas de demonstração |
| http://localhost:3000/entrar | Entrada dos painéis |

Na página de entrada há um botão para cada acesso de teste, sem digitar senha: administração, dono, atendente e dona da loja de roupas. As senhas de teste estão em `sistema/src/lib/demo/criar.ts` e só existem neste computador.

## Roteiro para conhecer

1. Faça um pedido na lancheria com o cupom `BEMVINDO10`.
2. Em outra aba, entre como **Zé** e aceite o pedido. A página do cliente muda sozinha.
3. No pedido, crie o link do entregador e abra: é a tela que ele usa na rua.
4. Em **Promoções e cupons**, use o simulador para ver o que o cliente pagaria.
5. Em **Aparência**, troque as cores e veja a prévia mudar.
6. Saia, entre como **Administração** e crie uma loja nova.

Para voltar ao começo, feche o sistema e rode o comando abaixo. O banco usado até ali fica guardado em `sistema/.dados`.

```powershell
.\.ferramentas\node\node.exe sistema\scripts\iniciar.mjs demo
```

## Bom saber

- **Animações:** o Windows deste computador está com os efeitos de animação desligados, e o sistema respeita isso. Para ver, ligue em Configurações > Acessibilidade > Efeitos visuais > Efeitos de animação e recarregue a página.
- Os números dos relatórios de demonstração são fictícios.
- As lojas de demonstração não têm WhatsApp cadastrado, então o botão abre a sua lista de contatos. Cadastre um número em **Contato e empresa**.
- A chave Pix das demonstrações é o exemplo do manual do Banco Central. Não pague.
- As ilustrações são exemplos. Cada loja envia as próprias fotos.
- O sistema não envia e-mail. Quem esquece a senha recebe um link gerado no painel.
- A importação aceita CSV ou células coladas do Excel, não o arquivo `.xlsx`.
- O som de pedido novo precisa do painel aberto e de um toque em **Ativar som**.
- O CEP digitado pelo cliente é consultado no serviço ViaCEP.
- Os textos de trocas e privacidade são um modelo. Peça a um advogado para revisar antes de vender.

## Outros documentos

- `docs/publicar.md`: como colocar na internet
- `projeto-whitelabel.md`: o projeto aprovado
