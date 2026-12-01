-- Issue #117 / DEC-INT-PO-132-001
-- RF-USR-005: official full name, job title and department are immutable after initial completion.
-- RF-USR-008: profile updates remain restricted to the authenticated owner.
-- Versioned for review; do not apply remotely until PO/DEV/SQA approval.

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
  v_current_name text;
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_phone text;
  v_bio text := nullif(trim(coalesce(p_bio, '')), '');
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido.' using errcode = '42501';
  end if;

  select p.full_name
    into v_current_name
    from public.profiles p
   where p.id = (select auth.uid())
   for update;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = '42501';
  end if;

  if v_name is distinct from v_current_name then
    raise exception 'O nome completo não pode ser alterado após a conclusão inicial do perfil.' using errcode = '42501';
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

  -- full_name, department, job_title, role, is_active and avatar_path stay unchanged.
  update public.profiles
     set birth_date = p_birth_date,
         phone = v_phone,
         bio = v_bio,
         updated_at = now()
   where id = (select auth.uid());
end;
$function$;

revoke all on function public.update_my_profile(text, date, text, text) from public, anon;
grant execute on function public.update_my_profile(text, date, text, text) to authenticated;
