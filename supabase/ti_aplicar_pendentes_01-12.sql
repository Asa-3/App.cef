-- =====================================================================
-- App.cef: aplicar o que faltou no banco (conferência de 01/12/2026)
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres"). Pode rodar mais de uma vez. Não apaga nada.
--
-- A conferência mostrou que estas partes NUNCA foram aplicadas:
--   A) 20261127150000 - administradores mudam o nome oficial dos colegas
--   B) 20261130120000 - cada pessoa dá nome aos seus contatos
--   C) 20261201120000 - tempo real das participações (aviso de "te adicionaram ao grupo")
-- No fim aparece uma tabela: tudo deve mostrar "ok".
-- =====================================================================

-- ======================= A) ADMINISTRADORES MUDAM NOME ==================
begin;

-- ---------------------------------------------------------------------
-- 1) Quem é administrador do app
-- ---------------------------------------------------------------------
create table if not exists public.app_admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;

-- Cada um só consegue ver se ele mesmo é administrador.
-- Sem regras de INSERT/UPDATE/DELETE: só a TI muda, pelo SQL Editor.
drop policy if exists "Cada um ve se e administrador" on public.app_admins;
create policy "Cada um ve se e administrador" on public.app_admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_active_user()
    and exists (select 1 from public.app_admins a where a.user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------
-- 2) Registro das trocas de nome (auditoria)
-- ---------------------------------------------------------------------
create table if not exists public.profile_name_changes (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id),
  old_name text not null,
  new_name text not null,
  changed_by uuid not null references public.profiles (id),
  changed_at timestamptz not null default now()
);
create index if not exists profile_name_changes_profile_idx
  on public.profile_name_changes (profile_id, changed_at desc);
alter table public.profile_name_changes enable row level security;

-- Só administradores consultam o registro. Ninguém grava direto:
-- só pela função abaixo. Sem UPDATE/DELETE (D2).
drop policy if exists "Administradores veem trocas de nome" on public.profile_name_changes;
create policy "Administradores veem trocas de nome" on public.profile_name_changes
  for select to authenticated
  using (public.is_app_admin());

-- ---------------------------------------------------------------------
-- 3) Trocar o nome de um colaborador (só administradores)
-- Mesmas regras do nome no Perfil: 3 a 120 caracteres.
-- ---------------------------------------------------------------------
create or replace function public.admin_update_colleague_name(p_user_id uuid, p_full_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_name text := regexp_replace(trim(coalesce(p_full_name, '')), '\s+', ' ', 'g');
  v_old text;
begin
  if v_me is null or not public.is_app_admin() then
    raise exception 'Só administradores do app podem mudar o nome de colegas.' using errcode = '42501';
  end if;
  if char_length(v_name) < 3 or char_length(v_name) > 120 then
    raise exception 'Informe o nome completo (3 a 120 caracteres).' using errcode = '22023';
  end if;

  select full_name into v_old from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Colaborador não encontrado.' using errcode = '22023';
  end if;
  if v_old = v_name then
    return v_name; -- nada mudou: não registra
  end if;

  update public.profiles set full_name = v_name, updated_at = now() where id = p_user_id;

  insert into public.profile_name_changes (profile_id, old_name, new_name, changed_by)
  values (p_user_id, v_old, v_name, v_me);

  return v_name;
end;
$$;

revoke execute on function public.is_app_admin() from public, anon;
revoke execute on function public.admin_update_colleague_name(uuid, text) from public, anon;
grant execute on function public.is_app_admin() to authenticated;
grant execute on function public.admin_update_colleague_name(uuid, text) to authenticated;

commit;

-- ======================= B) NOME DOS CONTATOS =========================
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
  if not exists (select 1 from public.profiles where id = p_contact_id) then
    raise exception 'Colaborador não encontrado.' using errcode = '22023';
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

-- ======================= C) TEMPO REAL DAS PARTICIPAÇÕES ==============
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_members'
  ) then
    alter publication supabase_realtime add table public.conversation_members;
  end if;
end $$;

-- Leitura dos nomes dos contatos pelo app (a regra de acesso limita aos próprios).
-- Explícito porque a migration da issue #26 revogou as permissões padrão das tabelas.
do $$
begin
  if to_regclass('public.contact_nicknames') is not null then
    grant select on public.contact_nicknames to authenticated;
  end if;
end $$;

notify pgrst, 'reload schema';

-- ======================= CONFERÊNCIA ===================================
select 'função is_app_admin' as item,
       case when has_function_privilege('authenticated', to_regprocedure('public.is_app_admin()'), 'execute') then 'ok' else 'ATENÇÃO' end as situacao
union all
select 'função admin_update_colleague_name',
       case when has_function_privilege('authenticated', to_regprocedure('public.admin_update_colleague_name(uuid,text)'), 'execute') then 'ok' else 'ATENÇÃO' end
union all
select 'função set_contact_nickname',
       case when has_function_privilege('authenticated', to_regprocedure('public.set_contact_nickname(uuid,text)'), 'execute') then 'ok' else 'ATENÇÃO' end
union all
select 'tabela contact_nicknames (RLS ligada e leitura liberada)',
       case when (select relrowsecurity from pg_class where oid = to_regclass('public.contact_nicknames'))
                 and has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'SELECT') then 'ok' else 'ATENÇÃO' end
union all
select 'tempo real conversation_members',
       case when exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                         and schemaname = 'public' and tablename = 'conversation_members') then 'ok' else 'ATENÇÃO' end
union all
select 'administradores do app cadastrados (rode ti_administradores_do_app.sql se for 0)',
       (select count(*)::text from public.app_admins);
