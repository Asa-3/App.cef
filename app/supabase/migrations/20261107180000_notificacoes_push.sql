-- =====================================================================
-- App.cef: notificações push (avisar de mensagem nova com o app fechado)
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pré-requisito: 20261107170000_dados_do_grupo.sql
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Deu certo se a última linha mostrar: "Notificações push ativadas ✅"
--
-- Como funciona:
--   1. Cada aparelho que ativa as notificações é registrado em push_subscriptions.
--   2. Mensagem nova -> o banco chama a função "send-push" (Edge Function),
--      com uma senha interna que só o banco e a função conhecem.
--   3. A função envia a notificação para os aparelhos dos OUTROS participantes.
--
-- Segurança:
--   - Cada pessoa só vê e só apaga os PRÓPRIOS aparelhos; gravação só por função.
--   - Senha interna e chaves de envio (VAPID) ficam no esquema "private",
--     fora da API. As chaves nascem dentro da própria função, no servidor.
--   - Funções internas só podem ser chamadas pela função de envio (service_role).
--   - Cada mensagem gera notificação uma única vez (sem reenvio) e só até 5 min
--     depois de enviada.
--   - Quem saiu do grupo ou foi desativado não recebe.
--   - Se o envio falhar, a mensagem é salva normalmente.
-- =====================================================================

begin;

-- 1) CHECAGEM: permissão e pré-requisitos
do $$
declare
  v_owner text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'messages');
begin
  if v_owner is null then
    raise exception 'A tabela "messages" não existe. Rode antes 20261106120000_conversas_mensagens_busca.sql.';
  end if;
  if not pg_has_role(current_user, v_owner, 'MEMBER') then
    raise exception 'SEM PERMISSÃO: o SQL Editor está rodando como "%" e as tabelas pertencem a "%". Peça acesso de Owner/Administrator ao dono da organização.', current_user, v_owner;
  end if;
  if to_regprocedure('public.get_group_info(uuid)') is null then
    raise exception 'Rode antes 20261107170000_dados_do_grupo.sql.';
  end if;
end $$;

-- Chamadas HTTP de dentro do banco (para acionar a função de envio)
create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------
-- 2) Configuração interna (fora da API)
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.push_settings (
  id integer primary key default 1 check (id = 1),
  function_url text not null,
  webhook_secret text not null,
  vapid_public_key text,
  vapid_private_key text,
  vapid_subject text not null default 'https://app-cef.vercel.app'
);
revoke all on private.push_settings from public, anon, authenticated;

-- A senha interna é gerada aqui mesmo, no banco (ninguém precisa digitar nem copiar)
insert into private.push_settings (id, function_url, webhook_secret)
values (
  1,
  'https://zaigcywclwqwvlpflkvc.supabase.co/functions/v1/send-push',
  encode(extensions.gen_random_bytes(32), 'hex')
)
on conflict (id) do nothing;

-- Mensagens que já geraram notificação (evita reenvio)
create table if not exists private.push_sent (
  message_id uuid primary key,
  sent_at timestamptz not null default now()
);
revoke all on private.push_sent from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3) Aparelhos registrados para receber notificações
-- ---------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Cada um ve os proprios aparelhos" on public.push_subscriptions;
create policy "Cada um ve os proprios aparelhos" on public.push_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.push_subscriptions from public, anon, authenticated;
grant select on public.push_subscriptions to authenticated;

-- Registra (ou atualiza) este aparelho para o usuário logado. Máximo de 10 aparelhos por pessoa.
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null
)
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
  if p_endpoint is null or p_endpoint !~ '^https://[^\s]+$' or char_length(p_endpoint) > 1000 then
    raise exception 'Endereço de notificação inválido.' using errcode = '22023';
  end if;
  if coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{40,200}={0,2}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{8,100}={0,2}$' then
    raise exception 'Chaves de notificação inválidas.' using errcode = '22023';
  end if;

  -- Se o aparelho era de outra pessoa (troca de conta), passa a ser de quem está logado agora
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth_key, user_agent)
  values (v_me, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = v_me, p256dh = excluded.p256dh, auth_key = excluded.auth_key,
        user_agent = excluded.user_agent, updated_at = now();

  delete from public.push_subscriptions
  where user_id = v_me
    and id not in (
      select s.id from public.push_subscriptions s
      where s.user_id = v_me
      order by s.updated_at desc
      limit 10
    );
end;
$$;

-- Remove este aparelho (ao desativar as notificações ou ao sair da conta)
create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Acesso não permitido' using errcode = '42501';
  end if;
  delete from public.push_subscriptions
  where endpoint = p_endpoint and user_id = (select auth.uid());
end;
$$;

-- ---------------------------------------------------------------------
-- 4) Funções internas: SÓ a função de envio (service_role) pode chamar
-- ---------------------------------------------------------------------
create or replace function public.push_get_settings()
returns table (webhook_secret text, vapid_public_key text, vapid_private_key text, vapid_subject text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.webhook_secret, s.vapid_public_key, s.vapid_private_key, s.vapid_subject
  from private.push_settings s
  where s.id = 1;
$$;

-- Guarda as chaves de envio geradas pela função (só na primeira vez)
create or replace function public.push_store_vapid(p_public text, p_private text)
returns void
language sql
security definer
set search_path = ''
as $$
  update private.push_settings
  set vapid_public_key = p_public, vapid_private_key = p_private
  where id = 1 and vapid_public_key is null;
$$;

-- Destinatários e texto da notificação de uma mensagem.
-- Marca a mensagem como notificada: uma segunda chamada não devolve nada.
create or replace function public.push_message_payload(p_message_id uuid)
returns table (endpoint text, p256dh text, auth_key text, conversation_id uuid, title text, body text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message record;
begin
  select m.id, m.conversation_id, m.sender_id, m.body, c.type, c.title as group_title, p.full_name as sender_name
  into v_message
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  join public.profiles p on p.id = m.sender_id
  where m.id = p_message_id
    and m.deleted_at is null
    and m.created_at > now() - interval '5 minutes';
  if not found then
    return;
  end if;

  insert into private.push_sent (message_id) values (p_message_id) on conflict do nothing;
  if not found then
    return; -- já notificada antes
  end if;

  return query
  select
    s.endpoint,
    s.p256dh,
    s.auth_key,
    v_message.conversation_id,
    case when v_message.type = 'group' then coalesce(v_message.group_title, 'Grupo') else v_message.sender_name end,
    left(
      case when v_message.type = 'group'
        then split_part(v_message.sender_name, ' ', 1) || ': ' || v_message.body
        else v_message.body
      end,
      180
    )
  from public.conversation_members cm
  join public.profiles rp on rp.id = cm.user_id and rp.is_active
  join public.push_subscriptions s on s.user_id = cm.user_id
  where cm.conversation_id = v_message.conversation_id
    and cm.left_at is null
    and cm.user_id <> v_message.sender_id;
end;
$$;

-- Remove aparelhos que não existem mais (o serviço de push respondeu "não encontrado")
create or replace function public.push_remove_subscriptions(p_endpoints text[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = any (p_endpoints);
$$;

revoke execute on function public.push_get_settings() from public, anon, authenticated;
revoke execute on function public.push_store_vapid(text, text) from public, anon, authenticated;
revoke execute on function public.push_message_payload(uuid) from public, anon, authenticated;
revoke execute on function public.push_remove_subscriptions(text[]) from public, anon, authenticated;
grant execute on function public.push_get_settings() to service_role;
grant execute on function public.push_store_vapid(text, text) to service_role;
grant execute on function public.push_message_payload(uuid) to service_role;
grant execute on function public.push_remove_subscriptions(text[]) to service_role;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
revoke execute on function public.delete_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.delete_push_subscription(text) to authenticated;

-- ---------------------------------------------------------------------
-- 5) Mensagem nova -> aciona a função de envio
-- Só chama se algum destinatário tem aparelho registrado.
-- Qualquer erro aqui é ignorado: a mensagem é salva de qualquer jeito.
-- ---------------------------------------------------------------------
create or replace function public.notify_push_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings record;
begin
  if new.deleted_at is not null then
    return new;
  end if;
  if not exists (
    select 1
    from public.conversation_members cm
    join public.push_subscriptions s on s.user_id = cm.user_id
    where cm.conversation_id = new.conversation_id
      and cm.left_at is null
      and cm.user_id <> new.sender_id
  ) then
    return new;
  end if;

  select function_url, webhook_secret into v_settings from private.push_settings where id = 1;
  if found then
    perform net.http_post(
      url := v_settings.function_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_settings.webhook_secret),
      body := jsonb_build_object('message_id', new.id),
      timeout_milliseconds := 5000
    );
  end if;
  return new;
exception when others then
  return new; -- notificação nunca impede a mensagem de ser salva
end;
$$;

drop trigger if exists on_message_push on public.messages;
create trigger on_message_push
  after insert on public.messages
  for each row execute function public.notify_push_on_message();

commit;

notify pgrst, 'reload schema';

select 'Notificações push ativadas ✅' as resultado;
