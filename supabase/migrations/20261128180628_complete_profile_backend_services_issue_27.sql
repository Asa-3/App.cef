-- Issue #27: profile services and authorized colleague lookup.
-- All client-facing profile operations remain scoped to the authenticated active user.
-- Direct profile writes remain unavailable; updates go through update_my_profile().

create unique index if not exists profiles_email_lower_trim_uidx
  on public.profiles (lower(trim(email)));

create or replace function public.get_my_profile()
returns table (
  id uuid,
  email text,
  full_name text,
  birth_date date,
  phone text,
  department text,
  job_title text,
  bio text,
  avatar_path text
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    p.id,
    p.email,
    p.full_name,
    p.birth_date,
    p.phone,
    p.department,
    p.job_title,
    p.bio,
    p.avatar_path
  from public.profiles p
  where p.id = (select auth.uid())
    and public.is_active_user();
$function$;

create or replace function public.update_my_profile(
  p_full_name text,
  p_birth_date date,
  p_phone text,
  p_bio text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_name text := trim(coalesce(p_full_name, ''));
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_phone text;
  v_bio text := nullif(trim(coalesce(p_bio, '')), '');
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido.' using errcode = '42501';
  end if;

  if char_length(v_name) < 3 or char_length(v_name) > 120 then
    raise exception 'Informe o nome completo (3 a 120 caracteres).' using errcode = '22023';
  end if;

  if p_birth_date is not null and (
    p_birth_date <= date '1900-01-01'
    or p_birth_date > current_date - interval '14 years'
    or p_birth_date < current_date - interval '110 years'
  ) then
    raise exception 'Data de nascimento inválida.' using errcode = '22023';
  end if;

  if nullif(trim(coalesce(p_phone, '')), '') is not null
     and char_length(v_phone_digits) not between 10 and 13 then
    raise exception 'Telefone inválido. Use DDD + número.' using errcode = '22023';
  end if;

  if v_bio is not null and char_length(v_bio) > 140 then
    raise exception 'O recado pode ter no máximo 140 caracteres.' using errcode = '22023';
  end if;

  if v_phone_digits = '' then
    v_phone := null;
  elsif left(trim(coalesce(p_phone, '')), 1) = '+' then
    v_phone := '+' || v_phone_digits;
  else
    v_phone := v_phone_digits;
  end if;

  -- Only personal fields are writable here. Email, department, job title,
  -- role, is_active and avatar_path cannot be changed through this RPC.
  update public.profiles
  set
    full_name = v_name,
    birth_date = p_birth_date,
    phone = v_phone,
    bio = v_bio,
    updated_at = now()
  where id = (select auth.uid());
end;
$function$;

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
security invoker
set search_path = ''
as $function$
  select
    p.id,
    p.full_name,
    p.email,
    p.department,
    p.job_title,
    p.avatar_path,
    p.bio
  from public.profiles p
  where public.is_active_user()
    and p.is_active
    and p.id <> (select auth.uid())
    and (
      nullif(trim(coalesce(p_query, '')), '') is null
      or strpos(
        extensions.unaccent(lower(p.full_name)),
        extensions.unaccent(lower(trim(p_query)))
      ) > 0
      or strpos(lower(p.email), lower(trim(p_query))) > 0
    )
    and (
      nullif(trim(coalesce(p_department, '')), '') is null
      or trim(p.department) = trim(p_department)
    )
    and (
      nullif(trim(coalesce(p_job_title, '')), '') is null
      or trim(p.job_title) = trim(p_job_title)
    )
  order by lower(p.full_name)
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$function$;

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
security invoker
set search_path = ''
as $function$
  select
    p.id,
    p.full_name,
    p.email,
    p.department,
    p.job_title,
    p.avatar_path,
    p.bio,
    p.phone,
    to_char(p.birth_date, 'DD/MM'),
    p.is_active
  from public.profiles p
  where public.is_active_user()
    and p.id = p_user_id
    and p.is_active;
$function$;

revoke all on function public.get_my_profile() from public, anon;
grant execute on function public.get_my_profile() to authenticated;

revoke all on function public.update_my_profile(text, date, text, text) from public, anon;
grant execute on function public.update_my_profile(text, date, text, text) to authenticated;

revoke all on function public.search_colleagues(text, text, text, integer) from public, anon;
grant execute on function public.search_colleagues(text, text, text, integer) to authenticated;

revoke all on function public.get_colleague(uuid) from public, anon;
grant execute on function public.get_colleague(uuid) to authenticated;
