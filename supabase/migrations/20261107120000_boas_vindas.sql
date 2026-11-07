-- =====================================================================
-- App.cef: tela de boas-vindas (perguntas do perfil no primeiro acesso)
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run
-- Pré-requisito: APLICAR_PERFIL_E_FOTO.sql
-- =====================================================================

-- Quando a pessoa concluiu as boas-vindas. Vazio = ainda vai ver a tela.
alter table public.profiles add column if not exists onboarding_completed_at timestamptz;

-- Quem já preencheu a data de nascimento não precisa responder de novo
update public.profiles
set onboarding_completed_at = now()
where onboarding_completed_at is null and birth_date is not null;

-- Marca as boas-vindas como concluídas para o usuário logado (só uma vez)
create or replace function public.complete_my_onboarding()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  update public.profiles
  set onboarding_completed_at = coalesce(onboarding_completed_at, now()), updated_at = now()
  where id = (select auth.uid());
end;
$$;

revoke execute on function public.complete_my_onboarding() from public, anon;
grant execute on function public.complete_my_onboarding() to authenticated;

notify pgrst, 'reload schema';

select 'Boas-vindas ativadas ✅' as resultado;
