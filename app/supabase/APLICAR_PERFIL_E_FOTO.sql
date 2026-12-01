-- =====================================================================
-- App.cef: PERFIL + FOTO (script único)
-- Junta as migrações 20261107100000 e 20261107110000. Pode rodar mais de uma vez.
--
-- COMO USAR: Supabase > SQL Editor > New query > colar TUDO > Run
-- Deu certo se a última linha do resultado mostrar: "Perfil e foto ativados ✅"
-- =====================================================================

-- 1) CHECAGEM: confirma se a conta tem permissão para alterar o banco
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'profiles');
begin
  if v_owner is null then
    raise exception 'A tabela "profiles" não existe. Rode antes o arquivo 20261106120000_conversas_mensagens_busca.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: este SQL Editor está rodando como "%" e a tabela pertence a "%". Sua conta provavelmente tem acesso só de leitura. Peça ao dono da organização no Supabase para mudar seu acesso para Owner/Administrator (Organization Settings > Team) ou para ele rodar este script.', current_user, v_owner;
  end if;
end $$;

-- 2) CAMPOS NOVOS DO PERFIL (a idade é calculada pela data de nascimento)
alter table public.profiles
  add column if not exists birth_date date,
  add column if not exists phone text,
  add column if not exists bio text,
  add column if not exists avatar_path text,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_birth_date_range') then
    alter table public.profiles
      add constraint profiles_birth_date_range check (birth_date is null or birth_date > date '1900-01-01');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_bio_length') then
    alter table public.profiles add constraint profiles_bio_length check (bio is null or char_length(bio) <= 140);
  end if;
end $$;

-- 3) PERFIL NASCE PREENCHIDO quando a TI cria o usuário com dados (metadados)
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

-- 4) EDITAR MEUS DADOS: o colaborador muda só nome, nascimento, telefone e recado
drop function if exists public.update_my_profile(text, date, text);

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
as $$
declare
  v_name text := trim(coalesce(p_full_name, ''));
  v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), '');
  v_bio text := nullif(trim(coalesce(p_bio, '')), '');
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
  if v_bio is not null and char_length(v_bio) > 140 then
    raise exception 'O recado pode ter no máximo 140 caracteres.' using errcode = '22023';
  end if;

  update public.profiles
  set full_name = v_name, birth_date = p_birth_date, phone = v_phone, bio = v_bio, updated_at = now()
  where id = (select auth.uid());
end;
$$;

-- 5) FOTO DE PERFIL: grava (ou remove, com null) a foto do próprio perfil
create or replace function public.update_my_avatar(p_avatar_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if p_avatar_path is not null and split_part(p_avatar_path, '/', 1) <> (select auth.uid())::text then
    raise exception 'Foto inválida.' using errcode = '22023';
  end if;
  update public.profiles set avatar_path = p_avatar_path, updated_at = now() where id = (select auth.uid());
end;
$$;

revoke execute on function public.update_my_profile(text, date, text, text) from public, anon;
revoke execute on function public.update_my_avatar(text) from public, anon;
grant execute on function public.update_my_profile(text, date, text, text) to authenticated;
grant execute on function public.update_my_avatar(text) to authenticated;

-- 6) ESPAÇO DAS FOTOS (privado, até 2 MB por foto)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Cada pessoa só mexe na própria pasta: avatars/<id do usuário>/arquivo.jpg
drop policy if exists "Colaboradores ativos veem fotos" on storage.objects;
create policy "Colaboradores ativos veem fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and public.is_active_user());

drop policy if exists "Colaborador envia a propria foto" on storage.objects;
create policy "Colaborador envia a propria foto" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_active_user()
  );

drop policy if exists "Colaborador troca a propria foto" on storage.objects;
create policy "Colaborador troca a propria foto" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Colaborador apaga a propria foto" on storage.objects;
create policy "Colaborador apaga a propria foto" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 7) Avisa a API para enxergar as funções novas na hora
notify pgrst, 'reload schema';

select 'Perfil e foto ativados ✅' as resultado;
