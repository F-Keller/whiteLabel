-- Fica fora do esquema "public", que o Supabase expõe pela API.
create schema if not exists app;

do $$ begin
  if not exists (select from pg_roles where rolname = 'app_loja') then
    create role app_loja nologin;
  end if;
end $$;
grant app_loja to current_user;
grant usage on schema app to app_loja;

create function app.loja_atual() returns uuid language sql stable as
$$ select nullif(current_setting('app.loja_id', true), '')::uuid $$;

-- Sistema -------------------------------------------------------------------
create table app.usuarios (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  nome text not null,
  senha_hash text,
  admin boolean not null default false,
  criado_em timestamptz not null default now()
);
create table app.sessoes (
  token_hash text primary key,
  tipo text not null check (tipo in ('usuario', 'conta')),
  dono_id uuid not null,
  expira_em timestamptz not null
);
create index on app.sessoes (tipo, dono_id);
create table app.links_senha (
  token_hash text primary key,
  tipo text not null check (tipo in ('usuario', 'conta')),
  dono_id uuid not null,
  expira_em timestamptz not null,
  usado_em timestamptz
);
create table app.tentativas (
  chave text not null,
  em timestamptz not null default now()
);
create index on app.tentativas (chave, em);
create table app.erros (
  id bigint generated always as identity primary key,
  caminho text, mensagem text, em timestamptz not null default now()
);
create table app.planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  preco int not null check (preco >= 0),
  descricao text not null default '',
  ativo boolean not null default true
);

-- Loja ----------------------------------------------------------------------
create table app.lojas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 2 and 50),
  nome text not null,
  descricao text not null default '',
  segmento text not null check (segmento in ('lancheria', 'restaurante', 'moda')),
  demonstracao boolean not null default false,
  suspensa boolean not null default false,
  plano_id uuid references app.planos (id),
  teste_ate date,
  vence_em date,
  tolerancia_dias int not null default 5,
  logo_id uuid,
  capa_id uuid,
  banners jsonb not null default '[]',
  tema jsonb not null,
  textos jsonb not null default '{}',
  whatsapp text not null default '',
  telefone text not null default '',
  email text not null default '',
  empresa jsonb not null default '{}',
  pix jsonb not null default '{"ativo": false, "chave": "", "nome": "", "cidade": ""}',
  pausada boolean not null default false,
  aceita_fora_horario boolean not null default false,
  horarios jsonb not null default '[]',
  fuso text not null default 'America/Sao_Paulo',
  entrega_ativa boolean not null default true,
  retirada_ativa boolean not null default true,
  pagamentos jsonb not null,
  expira_horas int not null default 24 check (expira_horas between 1 and 720),
  politicas jsonb not null default '{}',
  criado_em timestamptz not null default now()
);
create table app.slugs_antigos (
  slug text primary key,
  loja_id uuid not null references app.lojas (id) on delete cascade
);
create table app.membros (
  loja_id uuid not null references app.lojas (id) on delete cascade,
  usuario_id uuid not null references app.usuarios (id) on delete cascade,
  papel text not null check (papel in ('dono', 'atendente')),
  primary key (loja_id, usuario_id)
);
create table app.mensalidades (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  valor int not null check (valor >= 0),
  vale_ate date not null,
  registrado_por text not null,
  criado_em timestamptz not null default now()
);
create table app.imagens (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  dados bytea not null,
  criado_em timestamptz not null default now()
);

-- Catálogo --------------------------------------------------------------------
create table app.categorias (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  nome text not null,
  ordem int not null default 0,
  unique (loja_id, id)
);
create table app.produtos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  categoria_id uuid not null,
  nome text not null,
  descricao text not null default '',
  preco int not null check (preco >= 0),
  imagem_id uuid,
  destaque boolean not null default false,
  ativo boolean not null default true,
  esgotado boolean not null default false,
  estoque int check (estoque >= 0),
  permite_obs boolean not null default true,
  eixos jsonb not null default '[]',
  ordem int not null default 0,
  unique (loja_id, id),
  foreign key (loja_id, categoria_id) references app.categorias (loja_id, id)
);
create index on app.produtos (loja_id, categoria_id);
create table app.variacoes (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  produto_id uuid not null,
  opcoes jsonb not null,
  preco int check (preco >= 0),
  estoque int check (estoque >= 0),
  esgotado boolean not null default false,
  ordem int not null default 0,
  foreign key (loja_id, produto_id) references app.produtos (loja_id, id) on delete cascade
);
create index on app.variacoes (loja_id, produto_id);
create table app.grupos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  produto_id uuid not null,
  nome text not null,
  minimo int not null default 0 check (minimo >= 0),
  maximo int not null default 1 check (maximo >= 1),
  itens jsonb not null default '[]',
  ordem int not null default 0,
  check (minimo <= maximo),
  foreign key (loja_id, produto_id) references app.produtos (loja_id, id) on delete cascade
);
create index on app.grupos (loja_id, produto_id);

-- Entrega e regras --------------------------------------------------------------
create table app.areas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('bairro', 'cep', 'cidade', 'uf')),
  cidade text not null default '',
  bairros text[] not null default '{}',
  ufs text[] not null default '{}',
  cep_ini text not null default '',
  cep_fim text not null default '',
  taxa int check (taxa >= 0),
  prazo text not null default '',
  minimo int not null default 0 check (minimo >= 0),
  envio boolean not null default false,
  ativa boolean not null default true,
  ordem int not null default 0
);
create table app.regras (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  tipo text not null check (tipo in ('preco_item', 'desconto_valor', 'cupom', 'entrega_gratis', 'condicao_pagamento')),
  nome text not null,
  codigo text check (codigo = upper(codigo)),
  ativa boolean not null default true,
  inicio date, fim date,
  dias int[] not null default '{}',
  hora_ini text, hora_fim text,
  minimo int not null default 0 check (minimo >= 0),
  produtos uuid[] not null default '{}',
  categorias uuid[] not null default '{}',
  areas uuid[] not null default '{}',
  desconto_tipo text check (desconto_tipo in ('percentual', 'valor', 'preco', 'entrega')),
  desconto_valor int not null default 0 check (desconto_valor >= 0),
  soma boolean not null default true,
  limite_total int, limite_cliente int,
  pagamento jsonb,
  criado_em timestamptz not null default now(),
  check ((tipo = 'cupom') = (codigo is not null)),
  check (desconto_tipo is distinct from 'percentual' or desconto_valor <= 100)
);
create unique index on app.regras (loja_id, codigo) where codigo is not null;

-- Clientes e pedidos --------------------------------------------------------------
create table app.contas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  nome text not null,
  telefone text not null,
  email text not null check (email = lower(email)),
  senha_hash text,
  enderecos jsonb not null default '[]',
  criado_em timestamptz not null default now(),
  unique (loja_id, email),
  unique (loja_id, id)
);
create table app.bloqueados (
  loja_id uuid not null references app.lojas (id) on delete cascade,
  telefone text not null,
  criado_em timestamptz not null default now(),
  primary key (loja_id, telefone)
);
create table app.pedidos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references app.lojas (id) on delete cascade,
  codigo text not null,
  token text not null unique,
  chave text not null,
  status text not null default 'recebido',
  tipo text not null check (tipo in ('entrega', 'retirada', 'envio')),
  cliente_nome text not null,
  cliente_telefone text not null,
  conta_id uuid,
  endereco jsonb,
  area_nome text,
  prazo text not null default '',
  metodo text not null check (metodo in ('dinheiro', 'debito', 'credito', 'pix')),
  parcelas int not null default 1,
  troco_para int,
  subtotal int not null,
  descontos jsonb not null default '[]',
  desconto int not null default 0,
  cupom_id uuid,
  cupom_codigo text,
  entrega int,
  total int not null check (total >= 0),
  pago_em timestamptz,
  devolvido_em timestamptz,
  observacao text not null default '',
  rastreio text not null default '',
  motivo text not null default '',
  alerta text not null default '',
  entregador_token text unique,
  expira_em timestamptz not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (loja_id, codigo),
  unique (loja_id, chave),
  unique (loja_id, id),
  foreign key (loja_id, conta_id) references app.contas (loja_id, id) on delete set null (conta_id)
);
create index on app.pedidos (loja_id, criado_em desc);
create index on app.pedidos (loja_id, cliente_telefone);
create table app.pedido_itens (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  pedido_id uuid not null,
  produto_id uuid,
  variacao_id uuid,
  nome text not null,
  variacao text not null default '',
  adicionais jsonb not null default '[]',
  observacao text not null default '',
  quantidade int not null check (quantidade > 0),
  preco_original int not null,
  preco_unit int not null,
  total int not null,
  ordem int not null default 0,
  foreign key (loja_id, pedido_id) references app.pedidos (loja_id, id) on delete cascade
);
create index on app.pedido_itens (loja_id, pedido_id);
create table app.pedido_eventos (
  id bigint generated always as identity primary key,
  loja_id uuid not null,
  pedido_id uuid not null,
  status text not null,
  autor text not null,
  detalhe text not null default '',
  criado_em timestamptz not null default now(),
  foreign key (loja_id, pedido_id) references app.pedidos (loja_id, id) on delete cascade
);
create index on app.pedido_eventos (loja_id, pedido_id);
create table app.historico (
  id bigint generated always as identity primary key,
  loja_id uuid not null references app.lojas (id) on delete cascade,
  autor text not null,
  acao text not null,
  detalhe text not null default '',
  criado_em timestamptz not null default now()
);
create index on app.historico (loja_id, criado_em desc);

-- Separação entre lojas ---------------------------------------------------------
do $$
declare t text;
begin
  for t in select c.table_name from information_schema.columns c
           where c.table_schema = 'app' and c.column_name = 'loja_id'
  loop
    execute format('alter table app.%I enable row level security', t);
    execute format('create policy da_loja on app.%I to app_loja using (loja_id = app.loja_atual()) with check (loja_id = app.loja_atual())', t);
  end loop;
end $$;
alter table app.lojas enable row level security;
create policy da_loja on app.lojas to app_loja using (id = app.loja_atual()) with check (id = app.loja_atual());

grant select, insert, update, delete on app.imagens, app.categorias, app.produtos, app.variacoes, app.grupos,
  app.areas, app.regras, app.contas, app.bloqueados to app_loja;
grant select, insert, update on app.pedidos, app.pedido_itens to app_loja;
-- Histórico não pode ser reescrito pela loja.
grant select, insert on app.pedido_eventos, app.historico to app_loja;
grant select on app.membros, app.mensalidades, app.lojas to app_loja;
-- A loja não altera o próprio link, plano, vencimento ou suspensão.
grant update (nome, descricao, logo_id, capa_id, banners, tema, textos, whatsapp, telefone, email, empresa, pix,
  pausada, aceita_fora_horario, horarios, entrega_ativa, retirada_ativa, pagamentos, expira_horas, politicas)
  on app.lojas to app_loja;
