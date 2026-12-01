-- =====================================================================
-- App.cef: conversas, mensagens e busca
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run.
-- Regras de negócio aplicadas:
--   D1: usuários são criados pela TI (o perfil nasce automaticamente).
--   D2: mensagens nunca são apagadas fisicamente (exclusão lógica em deleted_at).
--   Permissão: cada pessoa só enxerga as conversas de que participa (RLS).
-- =====================================================================

-- Busca sem diferenciar acentos ("relatorio" encontra "relatório")
create extension if not exists unaccent with schema extensions;

do $$
begin
  if not exists (select 1 from pg_ts_config where cfgname = 'pt_unaccent') then
    create text search configuration public.pt_unaccent (copy = pg_catalog.portuguese);
    alter text search configuration public.pt_unaccent
      alter mapping for hword, hword_part, word with extensions.unaccent, portuguese_stem;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Perfis dos colaboradores (1 para 1 com auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  email text not null,
  full_name text not null default '',
  department text,
  job_title text,
  avatar_url text,
  role text not null default 'colaborador' check (role in ('colaborador', 'admin_ti')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Cria o perfil automaticamente quando a TI cadastra um usuário
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfis para usuários que já existiam antes desta migração
insert into public.profiles (id, email, full_name)
select u.id, u.email, split_part(u.email, '@', 1)
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Conversas, participantes e mensagens
-- ---------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('direct', 'group')),
  title text, -- obrigatório para grupos; em conversas diretas mostra o nome da outra pessoa
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  last_message_at timestamptz
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete restrict,
  role text not null default 'member' check (role in ('member', 'admin')),
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index if not exists conversation_members_user_idx on public.conversation_members (user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete restrict,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz, -- D2: "apagar" só oculta; o registro fica para auditoria
  search_vector tsvector generated always as (to_tsvector('public.pt_unaccent'::regconfig, body)) stored
);
create index if not exists messages_conversation_created_idx on public.messages (conversation_id, created_at desc);
create index if not exists messages_search_idx on public.messages using gin (search_vector);

-- Atualiza a data da última mensagem da conversa (para ordenar a lista)
create or replace function public.touch_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists on_message_created on public.messages;
create trigger on_message_created
  after insert on public.messages
  for each row execute function public.touch_conversation_last_message();

-- ---------------------------------------------------------------------
-- Funções auxiliares de permissão
-- (security definer evita recursão nas regras de acesso)
-- ---------------------------------------------------------------------
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_active
  );
$$;

create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members m
    where m.conversation_id = p_conversation_id and m.user_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Colaboradores ativos veem perfis" on public.profiles;
create policy "Colaboradores ativos veem perfis" on public.profiles
  for select to authenticated
  using (public.is_active_user());

drop policy if exists "Participantes veem a conversa" on public.conversations;
create policy "Participantes veem a conversa" on public.conversations
  for select to authenticated
  using (public.is_active_user() and public.is_conversation_member(id));

drop policy if exists "Participantes veem os membros" on public.conversation_members;
create policy "Participantes veem os membros" on public.conversation_members
  for select to authenticated
  using (public.is_active_user() and public.is_conversation_member(conversation_id));

drop policy if exists "Participantes leem mensagens" on public.messages;
create policy "Participantes leem mensagens" on public.messages
  for select to authenticated
  using (deleted_at is null and public.is_active_user() and public.is_conversation_member(conversation_id));

drop policy if exists "Participantes enviam mensagens" on public.messages;
create policy "Participantes enviam mensagens" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and deleted_at is null
    and public.is_active_user()
    and public.is_conversation_member(conversation_id)
  );
-- Sem regras de DELETE: mensagens não podem ser apagadas fisicamente (D2).

-- ---------------------------------------------------------------------
-- Busca (security invoker: as regras de acesso acima continuam valendo)
-- ---------------------------------------------------------------------

-- Nome exibido da conversa: título do grupo ou nome da outra pessoa
create or replace function public.conversation_display_title(p_conversation_id uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    c.title,
    (
      select string_agg(p.full_name, ', ' order by p.full_name)
      from public.conversation_members m
      join public.profiles p on p.id = m.user_id
      where m.conversation_id = c.id and m.user_id <> (select auth.uid())
    ),
    'Conversa'
  )
  from public.conversations c
  where c.id = p_conversation_id;
$$;

-- Transforma o texto digitado em consulta por prefixo: "relat mes" -> relat:* & mes:*
create or replace function public.build_search_query(p_query text)
returns tsquery
language sql
immutable
set search_path = ''
as $$
  select case when s.terms = '' then null else to_tsquery('public.pt_unaccent'::regconfig, s.terms) end
  from (
    select coalesce(string_agg(t || ':*', ' & '), '') as terms
    from unnest(regexp_split_to_array(trim(regexp_replace(lower(coalesce(p_query, '')), '[^[:alnum:]]+', ' ', 'g')), '\s+')) as t
    where t <> ''
  ) s;
$$;

create or replace function public.search_messages(p_query text, p_limit integer default 40)
returns table (
  message_id uuid,
  conversation_id uuid,
  conversation_title text,
  conversation_type text,
  sender_id uuid,
  sender_name text,
  created_at timestamptz,
  snippet text,
  rank real
)
language sql
stable
set search_path = ''
as $$
  with q as (select public.build_search_query(p_query) as tsq)
  select
    m.id,
    m.conversation_id,
    public.conversation_display_title(m.conversation_id),
    c.type,
    m.sender_id,
    p.full_name,
    m.created_at,
    -- ⟦ e ⟧ marcam o trecho encontrado; o app transforma em destaque
    ts_headline('public.pt_unaccent'::regconfig, m.body, q.tsq, 'StartSel=⟦, StopSel=⟧, MaxWords=22, MinWords=8, ShortWord=2'),
    ts_rank(m.search_vector, q.tsq)
  from q
  join public.messages m on q.tsq is not null and m.search_vector @@ q.tsq
  join public.conversations c on c.id = m.conversation_id
  join public.profiles p on p.id = m.sender_id
  where char_length(trim(coalesce(p_query, ''))) >= 2
  order by 9 desc, m.created_at desc
  limit least(greatest(coalesce(p_limit, 40), 1), 100);
$$;

create or replace function public.search_conversations(p_query text, p_limit integer default 20)
returns table (
  conversation_id uuid,
  title text,
  conversation_type text,
  last_message_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  with q as (
    select '%' || replace(replace(replace(extensions.unaccent(lower(trim(coalesce(p_query, '')))), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pattern
  )
  select c.id, public.conversation_display_title(c.id), c.type, c.last_message_at
  from public.conversations c, q
  where char_length(trim(coalesce(p_query, ''))) >= 2
    and (
      extensions.unaccent(lower(coalesce(c.title, ''))) like q.pattern
      or exists (
        select 1
        from public.conversation_members m
        join public.profiles p on p.id = m.user_id
        where m.conversation_id = c.id
          and m.user_id <> (select auth.uid())
          and extensions.unaccent(lower(p.full_name)) like q.pattern
      )
    )
  order by c.last_message_at desc nulls last
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

-- Só usuários logados podem chamar as funções
revoke execute on function public.search_messages(text, integer) from public, anon;
revoke execute on function public.search_conversations(text, integer) from public, anon;
revoke execute on function public.conversation_display_title(uuid) from public, anon;
grant execute on function public.search_messages(text, integer) to authenticated;
grant execute on function public.search_conversations(text, integer) to authenticated;
grant execute on function public.conversation_display_title(uuid) to authenticated;
