-- =====================================================================
-- App.cef: mensagens em tempo real e lista de conversas
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run.
-- Pré-requisito: 20261106120000_conversas_mensagens_busca.sql
-- =====================================================================

-- Liga o tempo real (Supabase Realtime) para novas mensagens.
-- O Realtime respeita as regras de acesso (RLS): cada pessoa só recebe
-- eventos das conversas de que participa.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- Lista de conversas do usuário logado, com a última mensagem (tela "Mensagens").
-- security invoker: as regras de acesso continuam valendo.
create or replace function public.list_my_conversations()
returns table (
  conversation_id uuid,
  title text,
  conversation_type text,
  last_activity_at timestamptz,
  last_message_body text,
  last_sender_id uuid,
  last_sender_name text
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
    p.full_name
  from public.conversations c
  left join lateral (
    select m.body, m.created_at, m.sender_id
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) lm on true
  left join public.profiles p on p.id = lm.sender_id
  order by 4 desc;
$$;

revoke execute on function public.list_my_conversations() from public, anon;
grant execute on function public.list_my_conversations() to authenticated;
