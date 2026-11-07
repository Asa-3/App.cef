-- =====================================================================
-- App.cef: diretório de colaboradores e início de conversas
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run
-- Pré-requisito: APLICAR_PERFIL_E_FOTO.sql
-- =====================================================================

-- Busca de colaboradores ativos por nome, setor, cargo ou e-mail (sem diferenciar acentos).
-- Sem texto, lista todos em ordem alfabética. security invoker: respeita as regras de acesso.
create or replace function public.search_colleagues(p_query text default null, p_limit integer default 50)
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
    and (
      q.pattern is null
      or extensions.unaccent(lower(
        p.full_name || ' ' || coalesce(p.department, '') || ' ' || coalesce(p.job_title, '') || ' ' || p.email
      )) like q.pattern
    )
  order by lower(p.full_name)
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- Perfil de um colega. Por privacidade, mostra só dia e mês do aniversário (sem o ano/idade).
create or replace function public.get_colleague(p_user_id uuid)
returns table (
  user_id uuid,
  full_name text,
  email text,
  department text,
  job_title text,
  avatar_path text,
  bio text,
  phone text,
  birthday text,
  is_active boolean
)
language sql
stable
set search_path = ''
as $$
  select p.id, p.full_name, p.email, p.department, p.job_title, p.avatar_path, p.bio, p.phone,
         to_char(p.birth_date, 'DD/MM'), p.is_active
  from public.profiles p
  where p.id = p_user_id;
$$;

-- Abre a conversa individual com um colega: devolve a existente ou cria uma nova.
create or replace function public.start_direct_conversation(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_conversation uuid;
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if p_other_user_id = v_me then
    raise exception 'Você não pode iniciar uma conversa com você mesmo.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_other_user_id and is_active) then
    raise exception 'Colaborador não encontrado ou desativado.' using errcode = '22023';
  end if;

  -- Evita criar duas conversas iguais se os dois tocarem ao mesmo tempo
  perform pg_advisory_xact_lock(hashtext(least(v_me, p_other_user_id)::text || greatest(v_me, p_other_user_id)::text));

  select c.id into v_conversation
  from public.conversations c
  where c.type = 'direct'
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = v_me)
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = p_other_user_id)
    and (select count(*) from public.conversation_members m where m.conversation_id = c.id) = 2
  order by c.created_at
  limit 1;

  if v_conversation is null then
    insert into public.conversations (type, created_by) values ('direct', v_me) returning id into v_conversation;
    insert into public.conversation_members (conversation_id, user_id) values (v_conversation, v_me), (v_conversation, p_other_user_id);
  end if;

  return v_conversation;
end;
$$;

revoke execute on function public.search_colleagues(text, integer) from public, anon;
revoke execute on function public.get_colleague(uuid) from public, anon;
revoke execute on function public.start_direct_conversation(uuid) from public, anon;
grant execute on function public.search_colleagues(text, integer) to authenticated;
grant execute on function public.get_colleague(uuid) to authenticated;
grant execute on function public.start_direct_conversation(uuid) to authenticated;

notify pgrst, 'reload schema';

select 'Diretório de colaboradores ativado ✅' as resultado;
