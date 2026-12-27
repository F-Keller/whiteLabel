# Como publicar

O sistema funciona hoje neste computador. Para os seus clientes abrirem pelo celular, ele precisa de duas contas suas: uma no Supabase, que guarda os dados, e uma na Vercel, que mostra o site. Eu não posso criar contas nem digitar senhas por você. Depois que as contas existirem, posso fazer o restante com você.

## O que só você pode fazer

1. **Supabase** (supabase.com): crie um projeto na região **South America (São Paulo)** e guarde a senha do banco.
2. **Vercel** (vercel.com): crie a conta. O plano grátis não permite uso comercial. Para vender, assine o Pro.
3. **Nome do sistema:** escolha o nome que vai no link, como `NOME.vercel.app`. "Balcão" é provisório.

## Passo a passo técnico

### 1. Banco de dados

No Supabase, abra **Connect** e copie o endereço **Transaction pooler**. Em **Database Settings > SSL**, baixe o certificado.

Crie o arquivo `sistema/.env.publicacao`. Ele nunca é enviado para a internet:

```
DATABASE_URL=endereço copiado, com a senha do banco
DATABASE_CA_CERT="conteúdo do certificado, com as quebras de linha"
NEXT_PUBLIC_URL_BASE=https://NOME.vercel.app
```

Na pasta principal, a que tem o `LEIA-ME.md`, rode:

```powershell
.\.ferramentas\node\node.exe sistema\scripts\iniciar.mjs migrar --publicado
```

```powershell
.\.ferramentas\node\node.exe sistema\scripts\iniciar.mjs admin --publicado "Seu nome" seu@email.com
```

O segundo comando mostra um link para você criar a senha de administrador. Ele só abre depois do passo 2.

Para ter as duas lojas de demonstração também na internet, rode antes de criar a primeira loja:

```powershell
.\.ferramentas\node\node.exe sistema\scripts\iniciar.mjs demo --publicado
```

Os acessos de teste deste computador não são criados na internet.

### 2. Site

Na Vercel, crie o projeto com a pasta raiz **`sistema`** e cadastre estas variáveis:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | O mesmo endereço do passo 1 |
| `DATABASE_CA_CERT` | O certificado do Supabase. Sem ele, a conexão é criptografada, mas a identidade do servidor não é conferida |
| `NEXT_PUBLIC_NOME_SISTEMA` | O nome que aparece nas telas |
| `NEXT_PUBLIC_URL_BASE` | `https://NOME.vercel.app` |
| `NEXT_PUBLIC_WHATSAPP_VENDAS` | Opcional. Seu número com DDD, para o botão "Quero a minha loja" |

As variáveis que começam com `NEXT_PUBLIC_` entram na compilação. Se mudar uma delas, publique de novo.

O arquivo `vercel.json` já escolhe a região de São Paulo.

### 3. Conferência

1. Abra o link da administração, crie a senha e entre.
2. Crie uma loja, cadastre o WhatsApp dela e faça um pedido pelo celular.
3. Confira se a mensagem chega e se o total é igual ao do painel.
4. Se usar Pix, escaneie o código com o aplicativo do banco e confira o nome de quem recebe antes de pagar.

## Domínio próprio, quando você comprar

1. Na Vercel, adicione `dominio.com.br` e `*.dominio.com.br` ao projeto. O segundo endereço exige usar os servidores de nome (nameservers) da Vercel.
2. Cadastre `NEXT_PUBLIC_DOMINIO_LOJAS=dominio.com.br`, mude `NEXT_PUBLIC_URL_BASE` para `https://dominio.com.br` e publique de novo.

Cada loja passa a abrir em `loja.dominio.com.br`, e os links antigos levam para o endereço novo.

## Cópia de segurança

O plano Pro do Supabase faz cópias diárias. No plano grátis, não conte com isso: use-o só para testar.
