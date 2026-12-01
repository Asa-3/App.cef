-- =====================================================================
-- App.cef: confirmação de envio, entrega e leitura (as "listras")
--   1 listra  = enviada (a mensagem está salva no servidor)
--   2 listras = entregue (chegou no aparelho de quem recebe: o app dele abriu/recebeu)
--   3 listras azuis = lida (quem recebe abriu a conversa)
-- Em grupo, só passa para entregue/lida quando TODOS os participantes receberam/leram.
-- Também liga o aviso de "você foi adicionado a um grupo".
--
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pré-requisitos: 20261107150000_lista_conversas_nao_lidas.sql e 20261107160000_grupos.sql
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Confirmação de leitura ativada ✅"
--
-- ATENÇÃO (mudança de regra): até aqui cada pessoa só via a PRÓPRIA leitura.
-- A partir deste script, os participantes de uma conversa veem até onde os
-- outros participantes receberam e leram (como no WhatsApp). Pedido do Gestor
-- de Tecnologia em 2026-11-19.
-- =====================================================================

begin;

-- 1) CHECAGEM: permissão e pré-requisitos
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'conversation_reads');
begin
  if v_owner is null then
    raise exception 'A tabela "conversation_reads" não existe. Rode antes 20261107150000_lista_conversas_nao_lidas.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: o SQL Editor está rodando como "%" e as tabelas pertencem a "%". Peça acesso de Owner/Administrator ao dono da organização.', current_user, v_owner;
  end if;
  if to_regprocedure('public.is_group_admin(uuid)') is null then
    raise exception 'Rode antes 20261107160000_grupos.sql.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) Até onde cada pessoa RECEBEU cada conversa (a leitura já existia)
-- ---------------------------------------------------------------------
alter table public.conversation_reads
  add column if not exists last_delivered_at timestamptz not null default '-infinity';

-- O que já foi lido conta como entregue
update public.conversation_reads
set last_delivered_at = last_read_at
where last_delivered_at < last_read_at;

-- ---------------------------------------------------------------------
-- 3) Quem pode ver as marcações: os participantes da conversa
-- (antes: só a própria). Gravação continua só pelas funções abaixo.
-- ---------------------------------------------------------------------
drop policy if exists "Cada um ve a propria leitura" on public.conversation_reads;
drop policy if exists "Participantes veem as leituras da conversa" on public.conversation_reads;
create policy "Participantes veem as leituras da conversa" on public.conversation_reads
  for select to authenticated
  using (public.is_active_user() and public.is_conversation_member(conversation_id));

-- ---------------------------------------------------------------------
-- 4) Marcar como lida: agora também conta como entregue
-- ---------------------------------------------------------------------
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if p_conversation_id is null or not public.is_conversation_member(p_conversation_id) then
    raise exception 'Conversa não encontrada.' using errcode = '42501';
  end if;

  insert into public.conversation_reads (conversation_id, user_id, last_read_at, last_delivered_at)
  values (p_conversation_id, v_me, now(), now())
  on conflict (conversation_id, user_id)
    do update set
      last_read_at = greatest(public.conversation_reads.last_read_at, excluded.last_read_at),
      last_delivered_at = greatest(public.conversation_reads.last_delivered_at, excluded.last_delivered_at);
end;
$$;

-- ---------------------------------------------------------------------
-- 5) Marcar como entregue: o app chama ao abrir e quando chega mensagem.
-- Só mexe nas conversas que têm mensagem nova de outra pessoa
-- (assim não gera atualização à toa). Devolve quantas conversas mudaram.
-- ---------------------------------------------------------------------
create or replace function public.mark_messages_delivered()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_count integer;
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;

  -- Conversa sem marcação ainda (ex.: grupo novo): cria sem marcar como lida
  insert into public.conversation_reads (conversation_id, user_id, last_read_at, last_delivered_at)
  select m.conversation_id, v_me, '-infinity', '-infinity'
  from public.conversation_members m
  where m.user_id = v_me and m.left_at is null
  on conflict (conversation_id, user_id) do nothing;

  update public.conversation_reads r
  set last_delivered_at = now()
  where r.user_id = v_me
    and exists (
      select 1 from public.conversation_members m
      where m.conversation_id = r.conversation_id and m.user_id = v_me and m.left_at is null
    )
    and exists (
      select 1 from public.messages msg
      where msg.conversation_id = r.conversation_id
        and msg.sender_id <> v_me
        and msg.deleted_at is null
        and msg.created_at > r.last_delivered_at
    );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------
-- 6) Recebimento e leitura dos OUTROS participantes de uma conversa.
-- O app usa joined_at para não esperar por quem entrou depois da mensagem.
-- Datas "-infinity" (nunca recebeu/leu) voltam como vazio.
-- ---------------------------------------------------------------------
drop function if exists public.get_conversation_receipts(uuid);
create function public.get_conversation_receipts(p_conversation_id uuid)
returns table (user_id uuid, joined_at timestamptz, delivered_at timestamptz, read_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not public.is_active_user() then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  if p_conversation_id is null or not public.is_conversation_member(p_conversation_id) then
    raise exception 'Conversa não encontrada.' using errcode = '42501';
  end if;

  return query
  select
    m.user_id,
    m.joined_at,
    case when isfinite(greatest(r.last_delivered_at, r.last_read_at))
      then greatest(r.last_delivered_at, r.last_read_at) end,
    case when isfinite(r.last_read_at) then r.last_read_at end
  from public.conversation_members m
  join public.profiles p on p.id = m.user_id and p.is_active
  left join public.conversation_reads r
    on r.conversation_id = m.conversation_id and r.user_id = m.user_id
  where m.conversation_id = p_conversation_id
    and m.left_at is null
    and m.user_id <> v_me;
end;
$$;

revoke execute on function public.mark_conversation_read(uuid) from public, anon;
revoke execute on function public.mark_messages_delivered() from public, anon;
revoke execute on function public.get_conversation_receipts(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.mark_messages_delivered() to authenticated;
grant execute on function public.get_conversation_receipts(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 7) Tempo real: as listras mudam na hora, e o aviso de "adicionado ao grupo".
-- O Realtime respeita as regras de acesso (RLS).
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_reads'
  ) then
    alter publication supabase_realtime add table public.conversation_reads;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_members'
  ) then
    alter publication supabase_realtime add table public.conversation_members;
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

select 'Confirmação de leitura ativada ✅' as resultado;
