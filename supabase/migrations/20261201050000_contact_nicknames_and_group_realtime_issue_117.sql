-- Issue #117 / DEC-INT-PO-132-001
-- Versioned reconciliation of private contact nicknames and group-membership Realtime.
-- This migration replaces the prior manual SQL script; do not apply until PO/DEV/SQA
-- approval, backup/restore evidence and migration-history reconciliation are complete.

-- ---------------------------------------------------------------------
-- 1) Private nicknames, isolated by owner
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

drop policy if exists "Cada um ve os nomes dos seus contatos" on public.contact_nicknames;
create policy "Cada um ve os nomes dos seus contatos"
  on public.contact_nicknames
  for select to authenticated
  using (owner_id = (select auth.uid()) and public.is_active_user());

revoke all on table public.contact_nicknames from public, anon, authenticated;
grant select on table public.contact_nicknames to authenticated;

-- ---------------------------------------------------------------------
-- 2) Set/remove a private nickname; target must be an active colleague.
-- ---------------------------------------------------------------------
create or replace function public.set_contact_nickname(p_contact_id uuid, p_nickname text)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_me uuid := (select auth.uid());
  v_name text := nullif(regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g'), '');
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido.' using errcode = '42501';
  end if;

  if p_contact_id is null or p_contact_id = v_me then
    raise exception 'Escolha um colega.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.profiles p
     where p.id = p_contact_id and p.is_active
  ) then
    raise exception 'Colaborador não encontrado ou inativo.' using errcode = '22023';
  end if;

  if v_name is null then
    delete from public.contact_nicknames
     where owner_id = v_me and contact_id = p_contact_id;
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
$function$;

revoke all on function public.set_contact_nickname(uuid, text) from public, anon;
grant execute on function public.set_contact_nickname(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3) Conversation titles use only the current user's private nickname.
-- ---------------------------------------------------------------------
create or replace function public.conversation_display_title(p_conversation_id uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $function$
  select coalesce(
    c.title,
    (
      select string_agg(coalesce(n.nickname, p.full_name), ', ' order by coalesce(n.nickname, p.full_name))
        from public.conversation_members m
        join public.profiles p on p.id = m.user_id
        left join public.contact_nicknames n
          on n.owner_id = (select auth.uid()) and n.contact_id = m.user_id
       where m.conversation_id = c.id
         and m.user_id <> (select auth.uid())
         and m.left_at is null
         and p.is_active
    ),
    'Conversa'
  )
    from public.conversations c
   where c.id = p_conversation_id
     and public.is_active_user();
$function$;

revoke all on function public.conversation_display_title(uuid) from public, anon;
grant execute on function public.conversation_display_title(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 4) Conversation search respects membership and private nicknames.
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
security invoker
set search_path = ''
as $function$
  with q as (
    select '%' || replace(replace(replace(extensions.unaccent(lower(trim(coalesce(p_query, '')))), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pattern
  )
  select c.id, public.conversation_display_title(c.id), c.type, c.last_message_at
    from public.conversations c, q
   where public.is_active_user()
     and char_length(trim(coalesce(p_query, ''))) >= 2
     and (
       extensions.unaccent(lower(coalesce(c.title, ''))) like q.pattern escape '\'
       or exists (
         select 1
           from public.conversation_members m
           join public.profiles p on p.id = m.user_id
           left join public.contact_nicknames n
             on n.owner_id = (select auth.uid()) and n.contact_id = m.user_id
          where m.conversation_id = c.id
            and m.user_id <> (select auth.uid())
            and m.left_at is null
            and p.is_active
            and (
              extensions.unaccent(lower(p.full_name)) like q.pattern escape '\'
              or extensions.unaccent(lower(coalesce(n.nickname, ''))) like q.pattern escape '\'
            )
       )
     )
   order by c.last_message_at desc nulls last
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
$function$;

revoke all on function public.search_conversations(text, integer) from public, anon;
grant execute on function public.search_conversations(text, integer) to authenticated;

-- ---------------------------------------------------------------------
-- 5) Group membership changes are delivered through Realtime. Existing RLS
-- policies on conversation_members continue to govern which rows each user sees.
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
      from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'conversation_members'
  ) then
    alter publication supabase_realtime add table public.conversation_members;
  end if;
end
$$;

notify pgrst, 'reload schema';
