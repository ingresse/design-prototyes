-- Banco dos protótipos no Supabase. Substitui o Upstash Redis.
--
-- Quem acessa: só as APIs da Vercel (api/*.ts), com a chave secreta do projeto.
-- Todas as tabelas têm RLS ligado e nenhuma policy, então a chave publicável
-- não lê nem grava nada. Dado fictício de protótipo: nunca grave dado real de cliente.

-- Atualiza `atualizado_em` em toda gravação.
create function public.tocar_atualizado_em() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Plataforma unificada (api/db.ts, src/plataforma): documentos JSON por coleção.
-- ---------------------------------------------------------------------------

create table public.plataforma_documentos (
  colecao text not null
    constraint colecao_conhecida check (colecao in ('eventos', 'pedidos', 'ingressos', 'usuarios', 'historico', 'organizacoes', 'criacoes', 'categorias')),
  id text not null constraint id_preenchido check (length(id) > 0),
  doc jsonb not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (colecao, id),
  constraint doc_com_o_mesmo_id check (doc ->> 'id' = id),
  constraint doc_ate_200kb check (octet_length(doc::text) <= 200000)
);
comment on table public.plataforma_documentos is 'Banco unificado da plataforma: um documento JSON por id em cada coleção (ver src/plataforma/modelo.ts).';

create trigger plataforma_documentos_atualizado_em
  before update on public.plataforma_documentos
  for each row execute function public.tocar_atualizado_em();

-- Versão da seed gravada. Uma linha só.
create table public.plataforma_meta (
  unica boolean primary key default true constraint uma_linha_so check (unica),
  versao text not null,
  em timestamptz not null default now()
);
comment on table public.plataforma_meta is 'Versão da seed da plataforma já gravada (SEED_VERSAO em src/plataforma/db/seed.ts).';

-- ---------------------------------------------------------------------------
-- Comentários nas telas (api/comments.ts, src/lib/comments).
-- ---------------------------------------------------------------------------

create table public.comentarios (
  id uuid primary key default gen_random_uuid(),
  pathname text,
  anchor_selector text not null default 'body',
  offset_x double precision not null default 0,
  offset_y double precision not null default 0,
  texto text not null constraint texto_ate_2000 check (char_length(texto) <= 2000),
  autor text not null constraint autor_de_1_a_60 check (char_length(autor) between 1 and 60),
  criado_em timestamptz not null default now()
);
comment on table public.comentarios is 'Comentários presos a um elemento de uma tela do protótipo.';

create table public.comentario_respostas (
  id uuid primary key default gen_random_uuid(),
  comentario_id uuid not null references public.comentarios (id) on delete cascade,
  texto text not null constraint texto_ate_2000 check (char_length(texto) <= 2000),
  autor text not null constraint autor_de_1_a_60 check (char_length(autor) between 1 and 60),
  criado_em timestamptz not null default now()
);
comment on table public.comentario_respostas is 'Respostas de um comentário. Somem junto com o comentário.';
create index comentario_respostas_comentario_id on public.comentario_respostas (comentario_id);

-- ---------------------------------------------------------------------------
-- Links curtos do Marketplace e do Totem (api/links.ts).
-- ---------------------------------------------------------------------------

create table public.links_curtos (
  id text primary key constraint id_e_hash_de_12 check (id ~ '^[0-9a-f]{12}$'),
  dados text not null,
  criado_em timestamptz not null default now()
);
comment on table public.links_curtos is 'Config do evento (base64) por id curto, derivado do SHA-256 do conteúdo. Nunca é sobrescrito.';

-- ---------------------------------------------------------------------------
-- Testes de usabilidade (api/usability.ts, src/lib/usability).
-- ---------------------------------------------------------------------------

create table public.usabilidade_testes (
  id text primary key,
  teste jsonb not null constraint teste_com_o_mesmo_id check (teste ->> 'id' = id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table public.usabilidade_testes is 'Testes de usabilidade. A ordem da lista é a de criação.';

create trigger usabilidade_testes_atualizado_em
  before update on public.usabilidade_testes
  for each row execute function public.tocar_atualizado_em();

-- Sem chave estrangeira para o teste: uma resposta de participante nunca é recusada,
-- mesmo que o teste não esteja no banco. Apagar o teste apaga as sessões (api/usability.ts).
create table public.usabilidade_sessoes (
  teste_id text not null,
  id text not null,
  sessao jsonb not null constraint sessao_com_os_mesmos_ids check (sessao ->> 'id' = id and sessao ->> 'testeId' = teste_id),
  criado_em timestamptz not null default now(),
  primary key (teste_id, id)
);
comment on table public.usabilidade_sessoes is 'Uma linha por participante de um teste de usabilidade.';

-- ---------------------------------------------------------------------------
-- Respostas do teste do checkout Pix (api/checkout-feedback.ts).
-- ---------------------------------------------------------------------------

create table public.checkout_feedback_respostas (
  id text primary key,
  resposta jsonb not null constraint resposta_com_o_mesmo_id check (resposta ->> 'id' = id),
  criado_em timestamptz not null default now()
);
comment on table public.checkout_feedback_respostas is 'Respostas do teste de usabilidade do checkout Pix.';

-- ---------------------------------------------------------------------------
-- Acesso: RLS ligado e nenhuma policy. Só a chave secreta (servidor) passa.
-- ---------------------------------------------------------------------------

alter table public.plataforma_documentos enable row level security;
alter table public.plataforma_meta enable row level security;
alter table public.comentarios enable row level security;
alter table public.comentario_respostas enable row level security;
alter table public.links_curtos enable row level security;
alter table public.usabilidade_testes enable row level security;
alter table public.usabilidade_sessoes enable row level security;
alter table public.checkout_feedback_respostas enable row level security;
