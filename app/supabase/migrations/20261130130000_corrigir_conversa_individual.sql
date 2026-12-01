-- =====================================================================
-- App.cef: corrigir "Seu acesso não permitiu esta ação (código 42501)"
-- ao abrir conversa individual com um colega.
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
--
-- O que faz:
--   1) Recria a função que abre a conversa individual (mesma regra de antes),
--      com o dono certo (postgres), para ela conseguir criar a conversa nova.
--   2) Garante a permissão de uso da função para quem está logado.
--   3) Mensagens claras: sessão expirada x usuário desativado.
--   4) No fim mostra uma tabela de conferência.
-- Não apaga nada.
-- =====================================================================

begin;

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
  if v_me is null then
    raise exception 'Sua sessão expirou. Saia do app e entre de novo.' using errcode = '42501';
  end if;
  if not public.is_active_user() then
    raise exception 'Seu usuário está desativado ou sem cadastro completo. Fale com a TI.' using errcode = '42501';
  end if;
  if p_other_user_id is null or p_other_user_id = v_me then
    raise exception 'Você não pode iniciar uma conversa com você mesmo.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_other_user_id and is_active) then
    raise exception 'Colaborador não encontrado ou desativado.' using errcode = '22023';
  end if;

  -- Evita criar duas conversas iguais se os dois tocarem ao mesmo tempo
  perform pg_advisory_xact_lock(hashtext(least(v_me, p_other_user_id)::text || greatest(v_me, p_other_user_id)::text));

  -- Já existe conversa individual entre os dois (ninguém saiu)? Reaproveita.
  select c.id into v_conversation
  from public.conversations c
  where c.type = 'direct'
    and exists (select 1 from public.conversation_members m
                where m.conversation_id = c.id and m.user_id = v_me and m.left_at is null)
    and exists (select 1 from public.conversation_members m
                where m.conversation_id = c.id and m.user_id = p_other_user_id and m.left_at is null)
    and (select count(*) from public.conversation_members m where m.conversation_id = c.id) = 2
  order by c.created_at
  limit 1;

  if v_conversation is null then
    insert into public.conversations (type, created_by) values ('direct', v_me) returning id into v_conversation;
    insert into public.conversation_members (conversation_id, user_id)
    values (v_conversation, v_me), (v_conversation, p_other_user_id);
  end if;

  return v_conversation;
end;
$$;

-- Dono = postgres (o mesmo das tabelas): assim a função consegue gravar a conversa nova
alter function public.start_direct_conversation(uuid) owner to postgres;

revoke execute on function public.start_direct_conversation(uuid) from public, anon;
grant execute on function public.start_direct_conversation(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';

-- Conferência: tudo deve mostrar "ok"
select 'dono da função' as item,
       pg_get_userbyid(p.proowner) as valor,
       case when pg_get_userbyid(p.proowner) = 'postgres' then 'ok' else 'ATENÇÃO' end as situacao
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'start_direct_conversation'
union all
select 'dono da tabela ' || c.relname,
       pg_get_userbyid(c.relowner),
       case when pg_get_userbyid(c.relowner) = 'postgres' then 'ok' else 'ATENÇÃO' end
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('conversations', 'conversation_members')
union all
select 'postgres ignora regras de acesso (RLS)',
       (select rolbypassrls::text from pg_roles where rolname = 'postgres'),
       case when (select rolbypassrls from pg_roles where rolname = 'postgres') then 'ok' else 'ATENÇÃO' end
union all
select 'logins sem cadastro (perfil)',
       (select count(*)::text from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)),
       case when exists (select 1 from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id))
            then 'ATENÇÃO' else 'ok' end
union all
select 'colaboradores desativados',
       (select count(*)::text from public.profiles where not is_active),
       'só confira se a pessoa com erro está entre eles';
