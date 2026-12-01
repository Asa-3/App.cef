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
