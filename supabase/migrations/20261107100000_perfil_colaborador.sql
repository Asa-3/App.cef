-- =====================================================================
-- App.cef: dados do colaborador no perfil (nome, nascimento, telefone...)
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run.
-- Pré-requisito: 20261106120000_conversas_mensagens_busca.sql
-- =====================================================================

-- Novos campos. A idade não é guardada: o app calcula pela data de nascimento.
alter table public.profiles
  add column if not exists birth_date date,
  add column if not exists phone text,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_birth_date_range') then
    alter table public.profiles
      add constraint profiles_birth_date_range check (birth_date is null or birth_date > date '1900-01-01');
  end if;
end $$;

-- Ao criar o usuário, já aproveita os dados enviados pela TI (convite com metadados)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, full_name, department, job_title, phone, birth_date)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(meta ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(meta ->> 'department'), ''),
    nullif(trim(meta ->> 'job_title'), ''),
    nullif(trim(meta ->> 'phone'), ''),
    case when (meta ->> 'birth_date') ~ '^\d{4}-\d{2}-\d{2}$' then (meta ->> 'birth_date')::date end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- O colaborador pode corrigir APENAS nome, nascimento e telefone.
-- Setor, cargo, papel e status continuam com a TI.
create or replace function public.update_my_profile(
  p_full_name text,
  p_birth_date date,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_full_name, ''));
  v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), '');
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if char_length(v_name) < 3 or char_length(v_name) > 120 then
    raise exception 'Informe o nome completo (3 a 120 caracteres).' using errcode = '22023';
  end if;
  if p_birth_date is not null and (p_birth_date <= date '1900-01-01' or p_birth_date > current_date - interval '14 years') then
    raise exception 'Data de nascimento inválida.' using errcode = '22023';
  end if;
  if v_phone is not null and char_length(v_phone) not between 10 and 14 then
    raise exception 'Telefone inválido. Use DDD + número.' using errcode = '22023';
  end if;

  update public.profiles
  set full_name = v_name, birth_date = p_birth_date, phone = v_phone, updated_at = now()
  where id = (select auth.uid());
end;
$$;

revoke execute on function public.update_my_profile(text, date, text) from public, anon;
grant execute on function public.update_my_profile(text, date, text) to authenticated;
