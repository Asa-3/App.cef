-- Só emitir notificações de anexos depois que o Storage confirmar o upload.
-- Mensagens antigas preservam o comportamento (DEFAULT true); novas mensagens file
-- começam pendentes e só são liberadas pela RPC autenticada após o upload.
alter table public.messages
  add column if not exists attachment_uploaded boolean not null default true;

create or replace function public.set_file_attachment_upload_pending()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.kind = 'file' then
    new.attachment_uploaded := false;
  else
    new.attachment_uploaded := true;
  end if;
  return new;
end;
$function$;

drop trigger if exists set_file_attachment_upload_pending_before_insert on public.messages;
create trigger set_file_attachment_upload_pending_before_insert
before insert on public.messages
for each row execute function public.set_file_attachment_upload_pending();

create or replace function public.notify_push_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_settings record;
begin
  if new.deleted_at is not null
    or (new.kind = 'file' and not new.attachment_uploaded) then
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

  select function_url, webhook_secret
    into v_settings
  from private.push_settings
  where id = 1;

  if found then
    perform net.http_post(
      url := v_settings.function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-secret', v_settings.webhook_secret
      ),
      body := jsonb_build_object('message_id', new.id),
      timeout_milliseconds := 5000
    );
  end if;

  return new;
exception when others then
  return new; -- notificação nunca impede a mensagem de ser salva
end;
$function$;

create or replace function public.persist_message_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.deleted_at is not null
    or (new.kind = 'file' and not new.attachment_uploaded) then
    return new;
  end if;

  insert into public.notifications (
    recipient_id, actor_id, conversation_id, message_id, event_type
  )
  select
    cm.user_id, new.sender_id, new.conversation_id, new.id, 'new_message'
  from public.conversation_members cm
  where cm.conversation_id = new.conversation_id
    and cm.user_id <> new.sender_id
    and cm.left_at is null
    and cm.joined_at <= new.created_at
  on conflict (recipient_id, event_type, message_id) do nothing;

  return new;
end;
$function$;

drop trigger if exists notify_push_after_attachment_upload on public.messages;
create trigger notify_push_after_attachment_upload
after update of attachment_uploaded on public.messages
for each row
when (old.attachment_uploaded is false and new.attachment_uploaded is true)
execute function public.notify_push_on_message();

drop trigger if exists persist_notification_after_attachment_upload on public.messages;
create trigger persist_notification_after_attachment_upload
after update of attachment_uploaded on public.messages
for each row
when (old.attachment_uploaded is false and new.attachment_uploaded is true)
execute function public.persist_message_notifications();

create or replace function public.complete_message_attachment_upload(p_message_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_sender_id uuid;
  v_kind text;
  v_deleted_at timestamptz;
  v_uploaded boolean;
begin
  if v_user_id is null or not public.is_active_user() then
    raise exception 'Acesso não permitido.' using errcode = '42501';
  end if;

  if p_message_id is null then
    raise exception 'Mensagem não encontrada.' using errcode = '22023';
  end if;

  select m.sender_id, m.kind, m.deleted_at, m.attachment_uploaded
    into v_sender_id, v_kind, v_deleted_at, v_uploaded
  from public.messages m
  where m.id = p_message_id
  for update;

  if not found then
    raise exception 'Mensagem não encontrada.' using errcode = 'P0002';
  end if;

  if v_sender_id <> v_user_id then
    raise exception 'Acesso não permitido.' using errcode = '42501';
  end if;

  if v_deleted_at is not null then
    raise exception 'A mensagem foi cancelada.' using errcode = '22023';
  end if;

  if v_kind <> 'file' then
    raise exception 'A mensagem não é um anexo.' using errcode = '22023';
  end if;

  -- Idempotente: permite repetir a chamada se a resposta anterior sofreu timeout.
  if v_uploaded then
    return true;
  end if;

  update public.messages
  set attachment_uploaded = true
  where id = p_message_id;

  return true;
end;
$function$;

revoke all on function public.complete_message_attachment_upload(uuid) from public, anon;
grant execute on function public.complete_message_attachment_upload(uuid) to authenticated;
