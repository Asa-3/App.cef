-- =====================================================================
-- App.cef: cada pessoa dá o nome que quiser aos seus contatos (apelido)
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Nome dos contatos ativado ✅"
--
-- Regras aplicadas:
--   - O nome que eu dou a um colega só aparece PARA MIM (como nos contatos
--     do celular). O nome oficial não muda para ninguém.
--   - Ninguém vê os nomes que os outros deram (nem o próprio colega).
--   - Nome de grupo NÃO entra aqui: continua sendo mudado só pelos
--     administradores do grupo.
--   - Apagar o nome do contato volta a mostrar o nome oficial.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) Nomes que cada pessoa deu aos seus contatos
-- ---------------------------------------------------------------------
create table if not exists public.contact_nicknames (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  contact_id uuid not null references public.profiles (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 60),
  updated_at timestamptz not null default now(),
  primary key (owner_id, contact_id),
  check (owner_id <> contact_id)
);
alter table public.contact_nicknames enable row level security;

-- Cada um só vê os próprios. Gravação só pela função abaixo.
drop policy if exists "Cada um ve os nomes dos seus contatos" on public.contact_nicknames;
create policy "Cada um ve os nomes dos seus contatos" on public.contact_nicknames
  for select to authenticated
  using (owner_id = (select auth.uid()) and public.is_active_user());

-- ---------------------------------------------------------------------
-- 2) Salvar ou apagar (nome vazio = volta ao nome oficial)
-- ---------------------------------------------------------------------
create or replace function public.set_contact_nickname(p_contact_id uuid, p_nickname text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_name text := nullif(regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g'), '');
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if p_contact_id is null or p_contact_id = v_me then
    raise exception 'Escolha um colega.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_contact_id and is_active) then
    raise exception 'Colaborador não encontrado ou inativo.' using errcode = '22023';
  end if;

  if v_name is null then
    delete from public.contact_nicknames where owner_id = v_me and contact_id = p_contact_id;
    return null;
  end if;
  if char_length(v_name) > 60 then
    raise exception 'O nome do contato pode ter no máximo 60 caracteres.' using errcode = '22023';
  end if;

  insert into public.contact_nicknames (owner_id, contact_id, nickname)
  values (v_me, p_contact_id, v_name)
  on conflict (owner_id, contact_id)
    do update set nickname = excluded.nickname, updated_at = now();
  return v_name;
end;
$$;

revoke execute on function public.set_contact_nickname(uuid, text) from public, anon;
grant execute on function public.set_contact_nickname(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3) Título da conversa individual usa o nome que EU dei ao contato
-- (grupos continuam com o nome do grupo)
-- ---------------------------------------------------------------------
create or replace function public.conversation_display_title(p_conversation_id uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    c.title,
    (
      select string_agg(coalesce(n.nickname, p.full_name), ', ' order by coalesce(n.nickname, p.full_name))
      from public.conversation_members m
      join public.profiles p on p.id = m.user_id
      left join public.contact_nicknames n
        on n.owner_id = (select auth.uid()) and n.contact_id = m.user_id
      where m.conversation_id = c.id and m.user_id <> (select auth.uid()) and m.left_at is null
    ),
    'Conversa'
  )
  from public.conversations c
  where c.id = p_conversation_id;
$$;

-- ---------------------------------------------------------------------
-- 4) Busca de conversas também acha pelo nome que eu dei ao contato
-- ---------------------------------------------------------------------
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
        left join public.contact_nicknames n
          on n.owner_id = (select auth.uid()) and n.contact_id = m.user_id
        where m.conversation_id = c.id
          and m.user_id <> (select auth.uid())
          and m.left_at is null
          and (
            extensions.unaccent(lower(p.full_name)) like q.pattern
            or extensions.unaccent(lower(coalesce(n.nickname, ''))) like q.pattern
          )
      )
    )
  order by c.last_message_at desc nulls last
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

commit;

notify pgrst, 'reload schema';

select 'Nome dos contatos ativado ✅' as resultado;
