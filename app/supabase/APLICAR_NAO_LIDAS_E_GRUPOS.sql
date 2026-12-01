-- =====================================================================
-- App.cef: SCRIPT ÚNICO (filtros de colaboradores + não lidas + grupos)
-- Junta, nesta ordem: 20261107140000, 20261107150000 e 20261107160000.
-- Pode rodar mais de uma vez.
--
-- COMO USAR: Supabase > SQL Editor > New query > colar TUDO > Run
-- (seletor de role em "postgres")
-- Deu certo se a última linha do resultado mostrar: "Grupos ativados ✅"
-- =====================================================================

-- =====================================================================
-- App.cef: busca de colaboradores por nome + filtros de setor e cargo
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run
-- Pré-requisito: 20261107130000_colaboradores.sql
-- =====================================================================

-- Substitui a busca anterior por uma versão com filtros (os parâmetros novos são opcionais)
drop function if exists public.search_colleagues(text, integer);

create or replace function public.search_colleagues(
  p_query text default null,
  p_department text default null,
  p_job_title text default null,
  p_limit integer default 50
)
returns table (
  user_id uuid,
  full_name text,
  email text,
  department text,
  job_title text,
  avatar_path text,
  bio text
)
language sql
stable
set search_path = ''
as $$
  with q as (
    select case
      when char_length(trim(coalesce(p_query, ''))) = 0 then null
      else '%' || replace(replace(replace(extensions.unaccent(lower(trim(p_query))), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    end as pattern
  )
  select p.id, p.full_name, p.email, p.department, p.job_title, p.avatar_path, p.bio
  from public.profiles p, q
  where p.is_active
    and p.id <> (select auth.uid())
    -- Busca por nome (e também e-mail, para achar quem ainda não completou o nome)
    and (
      q.pattern is null
      or extensions.unaccent(lower(p.full_name)) like q.pattern
      or lower(p.email) like q.pattern
    )
    -- Filtros (vazio = todos)
    and (nullif(trim(p_department), '') is null or trim(p.department) = trim(p_department))
    and (nullif(trim(p_job_title), '') is null or trim(p.job_title) = trim(p_job_title))
  order by lower(p.full_name)
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

-- Opções dos filtros: setores e cargos existentes, com quantas pessoas ativas há em cada um
create or replace function public.list_colleague_filters()
returns table (kind text, value text, total bigint)
language sql
stable
set search_path = ''
as $$
  select 'department', trim(p.department), count(*)
  from public.profiles p
  where p.is_active and p.id <> (select auth.uid()) and nullif(trim(p.department), '') is not null
  group by trim(p.department)
  union all
  select 'job_title', trim(p.job_title), count(*)
  from public.profiles p
  where p.is_active and p.id <> (select auth.uid()) and nullif(trim(p.job_title), '') is not null
  group by trim(p.job_title)
  order by 1, 2;
$$;

revoke execute on function public.search_colleagues(text, text, text, integer) from public, anon;
revoke execute on function public.list_colleague_filters() from public, anon;
grant execute on function public.search_colleagues(text, text, text, integer) to authenticated;
grant execute on function public.list_colleague_filters() to authenticated;

notify pgrst, 'reload schema';

select 'Filtros de colaboradores ativados ✅' as resultado;

-- =====================================================================
-- App.cef: lista de conversas com não lidas, foto e participantes
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pré-requisitos: 20261107090000_tempo_real_lista_conversas.sql e APLICAR_PERFIL_E_FOTO.sql
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Lista de conversas atualizada ✅"
-- =====================================================================

begin;

-- 1) CHECAGEM: permissão e pré-requisitos
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'conversation_members');
begin
  if v_owner is null then
    raise exception 'A tabela "conversation_members" não existe. Rode antes 20261106120000_conversas_mensagens_busca.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: o SQL Editor está rodando como "%" e as tabelas pertencem a "%". Peça acesso de Owner/Administrator ao dono da organização.', current_user, v_owner;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'avatar_path'
  ) then
    raise exception 'Falta a coluna profiles.avatar_path. Rode antes APLICAR_PERFIL_E_FOTO.sql.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) Até onde cada pessoa leu cada conversa.
-- Tabela separada dos participantes de propósito: cada pessoa só enxerga
-- a PRÓPRIA marcação (os colegas não sabem quando você leu).
-- A chave estrangeira composta garante que só participantes tenham marcação.
-- ---------------------------------------------------------------------
create table if not exists public.conversation_reads (
  conversation_id uuid not null,
  user_id uuid not null,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id),
  foreign key (conversation_id, user_id)
    references public.conversation_members (conversation_id, user_id) on delete cascade
);
create index if not exists conversation_reads_user_idx on public.conversation_reads (user_id);

alter table public.conversation_reads enable row level security;

drop policy if exists "Cada um ve a propria leitura" on public.conversation_reads;
create policy "Cada um ve a propria leitura" on public.conversation_reads
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_active_user());

-- Ninguém grava direto na tabela: só pela função mark_conversation_read (abaixo)
revoke all on public.conversation_reads from public, anon, authenticated;
grant select on public.conversation_reads to authenticated;

-- Conversas que já existiam começam como "lidas" (evita todo mundo ver
-- dezenas de não lidas antigas no dia da atualização)
insert into public.conversation_reads (conversation_id, user_id, last_read_at)
select m.conversation_id, m.user_id, now()
from public.conversation_members m
on conflict (conversation_id, user_id) do nothing;

-- ---------------------------------------------------------------------
-- 3) Marca a conversa como lida pelo usuário logado.
-- security definer para poder gravar, mas só grava a linha do próprio
-- usuário e só se ele for participante ativo da conversa.
-- ---------------------------------------------------------------------
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if p_conversation_id is null or not public.is_conversation_member(p_conversation_id) then
    raise exception 'Conversa não encontrada.' using errcode = '42501';
  end if;

  insert into public.conversation_reads (conversation_id, user_id, last_read_at)
  values (p_conversation_id, v_me, now())
  on conflict (conversation_id, user_id)
    do update set last_read_at = greatest(public.conversation_reads.last_read_at, excluded.last_read_at);
end;
$$;

-- ---------------------------------------------------------------------
-- 4) Lista de conversas: agora com não lidas, foto e nomes dos participantes.
-- security invoker: as regras de acesso (RLS) continuam valendo, e o filtro
-- de participante é repetido aqui como segunda proteção.
-- ---------------------------------------------------------------------
drop function if exists public.list_my_conversations();

create function public.list_my_conversations()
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
    -- Foto: em conversa individual, a da outra pessoa; em grupo, nenhuma (mostra iniciais)
    case when c.type = 'direct' then (
      select op.avatar_path
      from public.conversation_members om
      join public.profiles op on op.id = om.user_id
      where om.conversation_id = c.id and om.user_id <> (select auth.uid())
      limit 1
    ) end,
    -- Nomes dos outros participantes (para a pesquisa por participante); até 50
    (
      select string_agg(x.full_name, ', ' order by x.full_name)
      from (
        select mp.full_name
        from public.conversation_members mm
        join public.profiles mp on mp.id = mm.user_id
        where mm.conversation_id = c.id and mm.user_id <> (select auth.uid())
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
  -- Não lidas: mensagens de outras pessoas depois da última leitura (conta até 100; o app mostra "99+")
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

revoke execute on function public.mark_conversation_read(uuid) from public, anon;
revoke execute on function public.list_my_conversations() from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.list_my_conversations() to authenticated;

commit;

notify pgrst, 'reload schema';

select 'Lista de conversas atualizada ✅' as resultado;

-- =====================================================================
-- App.cef: grupos (criar grupo e gerenciar participantes)
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pré-requisito: 20261107150000_lista_conversas_nao_lidas.sql
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Grupos ativados ✅"
--
-- Regras:
--   - Qualquer colaborador ativo cria grupo; quem cria vira administrador.
--   - Só administradores adicionam, removem, renomeiam e mudam quem é administrador.
--   - Qualquer participante pode sair. Se o último administrador sair,
--     o participante mais antigo vira administrador.
--   - Máximo de 256 participantes por grupo.
--   - D2 (auditoria): sair/remover NÃO apaga o registro; marca left_at.
--     Quem saiu perde o acesso ao grupo e às mensagens.
--   - Todas as mudanças passam por funções que conferem as permissões.
--     Não há regra que permita gravar direto nas tabelas.
-- =====================================================================

begin;

-- 1) CHECAGEM: permissão e pré-requisitos
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'conversation_members');
begin
  if v_owner is null then
    raise exception 'A tabela "conversation_members" não existe. Rode antes 20261106120000_conversas_mensagens_busca.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: o SQL Editor está rodando como "%" e as tabelas pertencem a "%". Peça acesso de Owner/Administrator ao dono da organização.', current_user, v_owner;
  end if;
  if to_regclass('public.conversation_reads') is null then
    raise exception 'Rode antes 20261107150000_lista_conversas_nao_lidas.sql.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) Participantes: saída registrada (sem apagar) e quem adicionou
-- ---------------------------------------------------------------------
alter table public.conversation_members
  add column if not exists left_at timestamptz,
  add column if not exists added_by uuid references public.profiles (id) on delete restrict;

create index if not exists conversation_members_active_idx
  on public.conversation_members (conversation_id) where left_at is null;

-- Nome do grupo obrigatório (1 a 60). NOT VALID: não trava grupos de teste antigos.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'conversations_group_title') then
    alter table public.conversations
      add constraint conversations_group_title
      check (type <> 'group' or char_length(trim(coalesce(title, ''))) between 1 and 60) not valid;
  end if;
end $$;

-- Participante = está na conversa e NÃO saiu. Vale para todas as regras de acesso
-- (ler conversa, ver membros, ler e enviar mensagens, tempo real).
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
    where m.conversation_id = p_conversation_id
      and m.user_id = (select auth.uid())
      and m.left_at is null
  );
$$;

create or replace function public.is_group_admin(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members m
    join public.conversations c on c.id = m.conversation_id
    where m.conversation_id = p_conversation_id
      and m.user_id = (select auth.uid())
      and m.left_at is null
      and m.role = 'admin'
      and c.type = 'group'
  );
$$;

-- ---------------------------------------------------------------------
-- 3) Criar grupo
-- ---------------------------------------------------------------------
create or replace function public.create_group(p_title text, p_member_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_title text := trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  v_members uuid[];
  v_conversation uuid;
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if char_length(v_title) < 1 or char_length(v_title) > 60 then
    raise exception 'Dê um nome ao grupo (até 60 caracteres).' using errcode = '22023';
  end if;
  if cardinality(coalesce(p_member_ids, '{}')) > 1000 then
    raise exception 'Um grupo pode ter no máximo 256 participantes.' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct u.member_id), '{}') into v_members
  from unnest(coalesce(p_member_ids, '{}')) as u(member_id)
  where u.member_id is not null and u.member_id <> v_me;

  if cardinality(v_members) < 1 then
    raise exception 'Escolha pelo menos um participante.' using errcode = '22023';
  end if;
  if cardinality(v_members) > 255 then
    raise exception 'Um grupo pode ter no máximo 256 participantes.' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(v_members) as u(member_id)
    where not exists (select 1 from public.profiles p where p.id = u.member_id and p.is_active)
  ) then
    raise exception 'Algum colaborador escolhido não está disponível.' using errcode = '22023';
  end if;

  insert into public.conversations (type, title, created_by)
  values ('group', v_title, v_me)
  returning id into v_conversation;

  insert into public.conversation_members (conversation_id, user_id, role, added_by)
  values (v_conversation, v_me, 'admin', v_me);

  insert into public.conversation_members (conversation_id, user_id, role, added_by)
  select v_conversation, u.member_id, 'member', v_me
  from unnest(v_members) as u(member_id);

  return v_conversation;
end;
$$;

-- ---------------------------------------------------------------------
-- 4) Adicionar participantes (só administradores)
-- ---------------------------------------------------------------------
create or replace function public.add_group_members(p_conversation_id uuid, p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_members uuid[];
  v_current integer;
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  -- Trava o grupo: duas mudanças ao mesmo tempo não furam o limite nem as regras
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_group_admin(p_conversation_id) then
    raise exception 'Só administradores do grupo podem adicionar participantes.' using errcode = '42501';
  end if;
  if cardinality(coalesce(p_user_ids, '{}')) > 1000 then
    raise exception 'Um grupo pode ter no máximo 256 participantes.' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct u.member_id), '{}') into v_members
  from unnest(coalesce(p_user_ids, '{}')) as u(member_id)
  where u.member_id is not null
    and not exists (
      select 1 from public.conversation_members m
      where m.conversation_id = p_conversation_id and m.user_id = u.member_id and m.left_at is null
    );

  if cardinality(v_members) < 1 then
    raise exception 'Escolha pelo menos uma pessoa que ainda não está no grupo.' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(v_members) as u(member_id)
    where not exists (select 1 from public.profiles p where p.id = u.member_id and p.is_active)
  ) then
    raise exception 'Algum colaborador escolhido não está disponível.' using errcode = '22023';
  end if;

  select count(*) into v_current
  from public.conversation_members m
  where m.conversation_id = p_conversation_id and m.left_at is null;
  if v_current + cardinality(v_members) > 256 then
    raise exception 'Um grupo pode ter no máximo 256 participantes.' using errcode = '22023';
  end if;

  -- Quem já tinha saído volta como participante comum
  insert into public.conversation_members (conversation_id, user_id, role, added_by)
  select p_conversation_id, u.member_id, 'member', v_me
  from unnest(v_members) as u(member_id)
  on conflict (conversation_id, user_id) do update
    set left_at = null, joined_at = now(), role = 'member', added_by = v_me;

  -- Quem volta começa com tudo lido (não aparece como não lida o que foi falado sem ele)
  update public.conversation_reads r
  set last_read_at = now()
  where r.conversation_id = p_conversation_id and r.user_id = any (v_members);

  return cardinality(v_members);
end;
$$;

-- ---------------------------------------------------------------------
-- 5) Remover participante (só administradores; para si mesmo, usar "sair")
-- ---------------------------------------------------------------------
create or replace function public.remove_group_member(p_conversation_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_group_admin(p_conversation_id) then
    raise exception 'Só administradores do grupo podem remover participantes.' using errcode = '42501';
  end if;
  if p_user_id = v_me then
    raise exception 'Para sair, use "Sair do grupo".' using errcode = '22023';
  end if;

  update public.conversation_members
  set left_at = now(), role = 'member'
  where conversation_id = p_conversation_id and user_id = p_user_id and left_at is null;
  if not found then
    raise exception 'Esta pessoa não participa do grupo.' using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 6) Sair do grupo
-- ---------------------------------------------------------------------
create or replace function public.leave_group(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_conversation_member(p_conversation_id) then
    raise exception 'Grupo não encontrado.' using errcode = '42501';
  end if;

  update public.conversation_members
  set left_at = now(), role = 'member'
  where conversation_id = p_conversation_id and user_id = v_me and left_at is null;

  -- O grupo nunca fica sem administrador enquanto tiver gente
  if not exists (
    select 1 from public.conversation_members m
    where m.conversation_id = p_conversation_id and m.left_at is null and m.role = 'admin'
  ) then
    update public.conversation_members
    set role = 'admin'
    where (conversation_id, user_id) = (
      select m.conversation_id, m.user_id
      from public.conversation_members m
      where m.conversation_id = p_conversation_id and m.left_at is null
      order by m.joined_at, m.user_id
      limit 1
    );
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 7) Tornar / deixar de ser administrador (só administradores)
-- ---------------------------------------------------------------------
create or replace function public.set_group_admin(p_conversation_id uuid, p_user_id uuid, p_is_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_group_admin(p_conversation_id) then
    raise exception 'Só administradores do grupo podem mudar administradores.' using errcode = '42501';
  end if;
  if p_is_admin is null then
    raise exception 'Escolha a função do participante.' using errcode = '22023';
  end if;

  update public.conversation_members
  set role = case when p_is_admin then 'admin' else 'member' end
  where conversation_id = p_conversation_id and user_id = p_user_id and left_at is null;
  if not found then
    raise exception 'Esta pessoa não participa do grupo.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.conversation_members m
    where m.conversation_id = p_conversation_id and m.left_at is null and m.role = 'admin'
  ) then
    raise exception 'O grupo precisa de pelo menos um administrador.' using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 8) Renomear grupo (só administradores)
-- ---------------------------------------------------------------------
create or replace function public.rename_group(p_conversation_id uuid, p_title text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text := trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  perform 1 from public.conversations where id = p_conversation_id and type = 'group' for update;
  if not found or not public.is_group_admin(p_conversation_id) then
    raise exception 'Só administradores podem mudar o nome do grupo.' using errcode = '42501';
  end if;
  if char_length(v_title) < 1 or char_length(v_title) > 60 then
    raise exception 'Dê um nome ao grupo (até 60 caracteres).' using errcode = '22023';
  end if;

  update public.conversations set title = v_title where id = p_conversation_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 9) Participantes de um grupo (só para quem participa dele)
-- security invoker: as regras de acesso continuam valendo.
-- ---------------------------------------------------------------------
create or replace function public.list_group_members(p_conversation_id uuid)
returns table (
  user_id uuid,
  full_name text,
  avatar_path text,
  job_title text,
  department text,
  role text,
  joined_at timestamptz,
  is_active boolean
)
language sql
stable
set search_path = ''
as $$
  select p.id, p.full_name, p.avatar_path, p.job_title, p.department, m.role, m.joined_at, p.is_active
  from public.conversation_members m
  join public.conversations c on c.id = m.conversation_id and c.type = 'group'
  join public.profiles p on p.id = m.user_id
  where m.conversation_id = p_conversation_id
    and m.left_at is null
    and public.is_conversation_member(p_conversation_id)
  order by (m.role = 'admin') desc, lower(p.full_name);
$$;

-- ---------------------------------------------------------------------
-- 10) Funções existentes: ignorar quem saiu do grupo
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
      select string_agg(p.full_name, ', ' order by p.full_name)
      from public.conversation_members m
      join public.profiles p on p.id = m.user_id
      where m.conversation_id = c.id and m.user_id <> (select auth.uid()) and m.left_at is null
    ),
    'Conversa'
  )
  from public.conversations c
  where c.id = p_conversation_id;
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
          and m.left_at is null
          and extensions.unaccent(lower(p.full_name)) like q.pattern
      )
    )
  order by c.last_message_at desc nulls last
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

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
    case when c.type = 'direct' then (
      select op.avatar_path
      from public.conversation_members om
      join public.profiles op on op.id = om.user_id
      where om.conversation_id = c.id and om.user_id <> (select auth.uid()) and om.left_at is null
      limit 1
    ) end,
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
-- 11) Permissões: só usuários logados chamam as funções
-- ---------------------------------------------------------------------
revoke execute on function public.is_group_admin(uuid) from public, anon;
revoke execute on function public.create_group(text, uuid[]) from public, anon;
revoke execute on function public.add_group_members(uuid, uuid[]) from public, anon;
revoke execute on function public.remove_group_member(uuid, uuid) from public, anon;
revoke execute on function public.leave_group(uuid) from public, anon;
revoke execute on function public.set_group_admin(uuid, uuid, boolean) from public, anon;
revoke execute on function public.rename_group(uuid, text) from public, anon;
revoke execute on function public.list_group_members(uuid) from public, anon;
grant execute on function public.is_group_admin(uuid) to authenticated;
grant execute on function public.create_group(text, uuid[]) to authenticated;
grant execute on function public.add_group_members(uuid, uuid[]) to authenticated;
grant execute on function public.remove_group_member(uuid, uuid) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.set_group_admin(uuid, uuid, boolean) to authenticated;
grant execute on function public.rename_group(uuid, text) to authenticated;
grant execute on function public.list_group_members(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';

select 'Grupos ativados ✅' as resultado;
