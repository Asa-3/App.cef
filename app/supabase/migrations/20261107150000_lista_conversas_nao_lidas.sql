-- =====================================================================
-- App.cef: lista de conversas com não lidas, foto e participantes
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pré-requisitos: 20261107090000_tempo_real_lista_conversas.sql e APLICAR_PERFIL_E_FOTO.sql
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Lista de conversas atualizada ✅"
-- =====================================================================

begin;

-- 1) CHECAGEM: permissão e pré-requisitos
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'conversation_members');
begin
  if v_owner is null then
    raise exception 'A tabela "conversation_members" não existe. Rode antes 20261106120000_conversas_mensagens_busca.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: o SQL Editor está rodando como "%" e as tabelas pertencem a "%". Peça acesso de Owner/Administrator ao dono da organização.', current_user, v_owner;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'avatar_path'
  ) then
    raise exception 'Falta a coluna profiles.avatar_path. Rode antes APLICAR_PERFIL_E_FOTO.sql.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) Até onde cada pessoa leu cada conversa.
-- Tabela separada dos participantes de propósito: cada pessoa só enxerga
-- a PRÓPRIA marcação (os colegas não sabem quando você leu).
-- A chave estrangeira composta garante que só participantes tenham marcação.
-- ---------------------------------------------------------------------
create table if not exists public.conversation_reads (
  conversation_id uuid not null,
  user_id uuid not null,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id),
  foreign key (conversation_id, user_id)
    references public.conversation_members (conversation_id, user_id) on delete cascade
);
create index if not exists conversation_reads_user_idx on public.conversation_reads (user_id);

alter table public.conversation_reads enable row level security;

drop policy if exists "Cada um ve a propria leitura" on public.conversation_reads;
create policy "Cada um ve a propria leitura" on public.conversation_reads
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_active_user());

-- Ninguém grava direto na tabela: só pela função mark_conversation_read (abaixo)
revoke all on public.conversation_reads from public, anon, authenticated;
grant select on public.conversation_reads to authenticated;

-- Conversas que já existiam começam como "lidas" (evita todo mundo ver
-- dezenas de não lidas antigas no dia da atualização)
insert into public.conversation_reads (conversation_id, user_id, last_read_at)
select m.conversation_id, m.user_id, now()
from public.conversation_members m
on conflict (conversation_id, user_id) do nothing;

-- ---------------------------------------------------------------------
-- 3) Marca a conversa como lida pelo usuário logado.
-- security definer para poder gravar, mas só grava a linha do próprio
-- usuário e só se ele for participante ativo da conversa.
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

  insert into public.conversation_reads (conversation_id, user_id, last_read_at)
  values (p_conversation_id, v_me, now())
  on conflict (conversation_id, user_id)
    do update set last_read_at = greatest(public.conversation_reads.last_read_at, excluded.last_read_at);
end;
$$;

-- ---------------------------------------------------------------------
-- 4) Lista de conversas: agora com não lidas, foto e nomes dos participantes.
-- security invoker: as regras de acesso (RLS) continuam valendo, e o filtro
-- de participante é repetido aqui como segunda proteção.
-- ---------------------------------------------------------------------
drop function if exists public.list_my_conversations();

create function public.list_my_conversations()
returns table (
  conversation_id uuid,
  title text,
  conversation_type text,
  last_activity_at timestamptz,
  last_message_body text,
  last_sender_id uuid,
  last_sender_name text,
  unread_count integer,
  avatar_path text,
  member_names text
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
    p.full_name,
    unread.total,
    -- Foto: em conversa individual, a da outra pessoa; em grupo, nenhuma (mostra iniciais)
    case when c.type = 'direct' then (
      select op.avatar_path
      from public.conversation_members om
      join public.profiles op on op.id = om.user_id
      where om.conversation_id = c.id and om.user_id <> (select auth.uid())
      limit 1
    ) end,
    -- Nomes dos outros participantes (para a pesquisa por participante); até 50
    (
      select string_agg(x.full_name, ', ' order by x.full_name)
      from (
        select mp.full_name
        from public.conversation_members mm
        join public.profiles mp on mp.id = mm.user_id
        where mm.conversation_id = c.id and mm.user_id <> (select auth.uid())
        order by mp.full_name
        limit 50
      ) x
    )
  from public.conversations c
  left join public.conversation_reads r
    on r.conversation_id = c.id and r.user_id = (select auth.uid())
  left join lateral (
    select m.body, m.created_at, m.sender_id
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) lm on true
  left join public.profiles p on p.id = lm.sender_id
  -- Não lidas: mensagens de outras pessoas depois da última leitura (conta até 100; o app mostra "99+")
  cross join lateral (
    select count(*)::integer as total
    from (
      select 1
      from public.messages um
      where um.conversation_id = c.id
        and um.sender_id <> (select auth.uid())
        and um.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
      limit 100
    ) u
  ) unread
  where public.is_conversation_member(c.id)
  order by 4 desc, c.id;
$$;

revoke execute on function public.mark_conversation_read(uuid) from public, anon;
revoke execute on function public.list_my_conversations() from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.list_my_conversations() to authenticated;

commit;

notify pgrst, 'reload schema';

select 'Lista de conversas atualizada ✅' as resultado;
