-- =====================================================================
-- App.cef: administradores do app mudam o nome oficial dos colegas
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Troca de nome pelos administradores ativada ✅"
--
-- Regras aplicadas:
--   - Novo papel: administrador do app. Só a TI define quem é, pelo SQL
--     (arquivo supabase/ti_administradores_do_app.sql). Ninguém se torna
--     administrador pelo app.
--   - Só administradores ativos podem mudar o nome de outro colaborador.
--   - O nome novo vale para todos: conversas, lista, busca e diretório.
--   - Cada troca fica registrada (quem mudou, nome antigo, nome novo e quando).
--     O registro não pode ser alterado nem apagado (D2).
--   - Cada pessoa continua podendo mudar o próprio nome no Perfil.
-- =====================================================================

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

notify pgrst, 'reload schema';

select 'Troca de nome pelos administradores ativada ✅' as resultado;
