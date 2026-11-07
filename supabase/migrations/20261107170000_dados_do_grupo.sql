-- =====================================================================
-- App.cef: dados do grupo (nome, descrição e foto)
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pré-requisito: 20261107160000_grupos.sql (ou APLICAR_NAO_LIDAS_E_GRUPOS.sql)
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Dados do grupo ativados ✅"
--
-- Regras:
--   - Só administradores mudam nome, descrição e foto.
--   - Descrição: até 500 caracteres (opcional).
--   - Foto: espaço PRIVADO "group-avatars"; só participantes do grupo veem.
--     Caminho obrigatório: <id do grupo>/<número>.jpg
-- =====================================================================

begin;

-- 1) CHECAGEM: permissão e pré-requisitos
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'conversations');
begin
  if v_owner is null then
    raise exception 'A tabela "conversations" não existe. Rode antes 20261106120000_conversas_mensagens_busca.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: o SQL Editor está rodando como "%" e as tabelas pertencem a "%". Peça acesso de Owner/Administrator ao dono da organização.', current_user, v_owner;
  end if;
  if to_regprocedure('public.is_group_admin(uuid)') is null then
    raise exception 'Rode antes 20261107160000_grupos.sql (ou APLICAR_NAO_LIDAS_E_GRUPOS.sql).';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) Campos novos do grupo
-- ---------------------------------------------------------------------
alter table public.conversations
  add column if not exists description text,
  add column if not exists avatar_path text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'conversations_description_length') then
    alter table public.conversations
      add constraint conversations_description_length check (description is null or char_length(description) <= 500);
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 3) Espaço das fotos de grupo (Storage PRIVADO)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('group-avatars', 'group-avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Id do grupo a partir do caminho do arquivo ("<uuid>/123.jpg"); null se o caminho for inválido
create or replace function public.group_id_from_path(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(coalesce(p_name, ''), '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then split_part(p_name, '/', 1)::uuid
  end;
$$;

drop policy if exists "Participantes veem a foto do grupo" on storage.objects;
create policy "Participantes veem a foto do grupo" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'group-avatars'
    and public.is_active_user()
    and public.is_conversation_member(public.group_id_from_path(name))
  );

drop policy if exists "Admin envia a foto do grupo" on storage.objects;
create policy "Admin envia a foto do grupo" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'group-avatars'
    and public.is_active_user()
    and public.is_group_admin(public.group_id_from_path(name))
  );

drop policy if exists "Admin troca a foto do grupo" on storage.objects;
create policy "Admin troca a foto do grupo" on storage.objects
  for update to authenticated
  using (bucket_id = 'group-avatars' and public.is_active_user() and public.is_group_admin(public.group_id_from_path(name)))
  with check (bucket_id = 'group-avatars' and public.is_active_user() and public.is_group_admin(public.group_id_from_path(name)));

drop policy if exists "Admin apaga a foto do grupo" on storage.objects;
create policy "Admin apaga a foto do grupo" on storage.objects
  for delete to authenticated
  using (bucket_id = 'group-avatars' and public.is_active_user() and public.is_group_admin(public.group_id_from_path(name)));

-- ---------------------------------------------------------------------
-- 4) Salvar nome e descrição (só administradores)
-- ---------------------------------------------------------------------
create or replace function public.update_group_details(p_conversation_id uuid, p_title text, p_description text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text := trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  v_description text := nullif(trim(coalesce(p_description, '')), '');
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_group_admin(p_conversation_id) then
    raise exception 'Só administradores podem mudar os dados do grupo.' using errcode = '42501';
  end if;
  if char_length(v_title) < 1 or char_length(v_title) > 60 then
    raise exception 'Dê um nome ao grupo (até 60 caracteres).' using errcode = '22023';
  end if;
  if v_description is not null and char_length(v_description) > 500 then
    raise exception 'A descrição pode ter no máximo 500 caracteres.' using errcode = '22023';
  end if;

  update public.conversations
  set title = v_title, description = v_description
  where id = p_conversation_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5) Gravar (ou remover, com null) a foto do grupo (só administradores)
-- Só aceita arquivo dentro da pasta do próprio grupo.
-- ---------------------------------------------------------------------
create or replace function public.set_group_avatar(p_conversation_id uuid, p_avatar_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_group_admin(p_conversation_id) then
    raise exception 'Só administradores podem mudar a foto do grupo.' using errcode = '42501';
  end if;
  if p_avatar_path is not null and p_avatar_path !~ ('^' || p_conversation_id::text || '/[0-9]{1,20}\.jpg$') then
    raise exception 'Foto inválida.' using errcode = '22023';
  end if;

  update public.conversations set avatar_path = p_avatar_path where id = p_conversation_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 6) Dados do grupo para a tela (só participantes)
-- security invoker: as regras de acesso continuam valendo.
-- ---------------------------------------------------------------------
create or replace function public.get_group_info(p_conversation_id uuid)
returns table (
  title text,
  description text,
  avatar_path text,
  created_at timestamptz,
  created_by_name text
)
language sql
stable
set search_path = ''
as $$
  select c.title, c.description, c.avatar_path, c.created_at, p.full_name
  from public.conversations c
  left join public.profiles p on p.id = c.created_by
  where c.id = p_conversation_id
    and c.type = 'group'
    and public.is_conversation_member(c.id);
$$;

-- ---------------------------------------------------------------------
-- 7) Lista de conversas: grupos passam a mostrar a própria foto
-- ---------------------------------------------------------------------
create or replace function public.list_my_conversations()
returns table (
  conversation_id uuid,
  title text,
  conversation_type text,
  last_activity_at timestamptz,
  last_message_body text,
  last_sender_id uuid,
  last_sender_name text,
  unread_count integer,
  avatar_path text,
  member_names text
)
language sql
stable
set search_path = ''
as $$
  select
    c.id,
    public.conversation_display_title(c.id),
    c.type,
    coalesce(lm.created_at, c.created_at),
    lm.body,
    lm.sender_id,
    p.full_name,
    unread.total,
    -- Individual: foto da outra pessoa (espaço "avatars"); grupo: foto do grupo (espaço "group-avatars")
    case when c.type = 'direct' then (
      select op.avatar_path
      from public.conversation_members om
      join public.profiles op on op.id = om.user_id
      where om.conversation_id = c.id and om.user_id <> (select auth.uid()) and om.left_at is null
      limit 1
    ) else c.avatar_path end,
    (
      select string_agg(x.full_name, ', ' order by x.full_name)
      from (
        select mp.full_name
        from public.conversation_members mm
        join public.profiles mp on mp.id = mm.user_id
        where mm.conversation_id = c.id and mm.user_id <> (select auth.uid()) and mm.left_at is null
        order by mp.full_name
        limit 50
      ) x
    )
  from public.conversations c
  left join public.conversation_reads r
    on r.conversation_id = c.id and r.user_id = (select auth.uid())
  left join lateral (
    select m.body, m.created_at, m.sender_id
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) lm on true
  left join public.profiles p on p.id = lm.sender_id
  cross join lateral (
    select count(*)::integer as total
    from (
      select 1
      from public.messages um
      where um.conversation_id = c.id
        and um.sender_id <> (select auth.uid())
        and um.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
      limit 100
    ) u
  ) unread
  where public.is_conversation_member(c.id)
  order by 4 desc, c.id;
$$;

-- ---------------------------------------------------------------------
-- 8) Permissões
-- ---------------------------------------------------------------------
revoke execute on function public.update_group_details(uuid, text, text) from public, anon;
revoke execute on function public.set_group_avatar(uuid, text) from public, anon;
revoke execute on function public.get_group_info(uuid) from public, anon;
grant execute on function public.update_group_details(uuid, text, text) to authenticated;
grant execute on function public.set_group_avatar(uuid, text) to authenticated;
grant execute on function public.get_group_info(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';

select 'Dados do grupo ativados ✅' as resultado;
