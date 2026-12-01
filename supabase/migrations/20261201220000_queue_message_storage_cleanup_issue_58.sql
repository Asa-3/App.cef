-- Issue #58: durable queue for physical deletion of message attachments.
-- The queue is created by the soft-delete transaction and processed by an authenticated
-- Edge Function. Storage cleanup failure never restores access to a deleted message.

create table if not exists public.message_storage_cleanup_jobs (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  conversation_id uuid not null,
  actor_id uuid not null,
  bucket_id text not null check (bucket_id in ('chat-media', 'message-attachments')),
  object_path text not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'failed', 'completed')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (bucket_id, object_path)
);

create index if not exists message_storage_cleanup_actor_pending_idx
  on public.message_storage_cleanup_jobs (actor_id, status, next_attempt_at, created_at);

alter table public.message_storage_cleanup_jobs enable row level security;
revoke all on public.message_storage_cleanup_jobs from public, anon, authenticated;
grant all on public.message_storage_cleanup_jobs to service_role;

comment on table public.message_storage_cleanup_jobs is
  'Durable outbox for physical Storage cleanup after message soft deletion. Contains no message body or file content.';

create or replace function public.enqueue_deleted_message_storage_cleanup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.deleted_at is null and new.deleted_at is not null and old.attachment_path is not null then
    insert into public.message_storage_cleanup_jobs (
      message_id, conversation_id, actor_id, bucket_id, object_path
    )
    values (
      old.id,
      old.conversation_id,
      coalesce((select auth.uid()), old.sender_id),
      case when old.kind = 'file' then 'message-attachments' else 'chat-media' end,
      old.attachment_path
    )
    on conflict (bucket_id, object_path) do nothing;
  end if;
  return new;
end;
$function$;

revoke all on function public.enqueue_deleted_message_storage_cleanup() from public, anon, authenticated;
drop trigger if exists enqueue_deleted_message_storage_cleanup on public.messages;
create trigger enqueue_deleted_message_storage_cleanup
after update of deleted_at on public.messages
for each row
execute function public.enqueue_deleted_message_storage_cleanup();

create or replace function public.claim_my_message_storage_cleanup_jobs(
  p_limit integer default 10,
  p_message_id uuid default null
)
returns table (job_id uuid, bucket_id text, object_path text, attempts integer)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 10));
begin
  if v_user_id is null or not public.is_active_user() then
    raise exception 'Acesso não permitido.' using errcode = '42501';
  end if;

  return query
  with picked as (
    select j.id
    from public.message_storage_cleanup_jobs j
    where j.actor_id = v_user_id
      and (p_message_id is null or j.message_id = p_message_id)
      and (
        (j.status in ('pending', 'failed') and j.next_attempt_at <= now())
        or (j.status = 'processing' and j.updated_at < now() - interval '5 minutes')
      )
    order by j.created_at
    limit v_limit
    for update skip locked
  )
  update public.message_storage_cleanup_jobs j
  set status = 'processing',
      attempts = j.attempts + 1,
      updated_at = now(),
      last_error = null
  from picked
  where j.id = picked.id
  returning j.id, j.bucket_id, j.object_path, j.attempts;
end;
$function$;

revoke all on function public.claim_my_message_storage_cleanup_jobs(integer, uuid) from public, anon;
grant execute on function public.claim_my_message_storage_cleanup_jobs(integer, uuid) to authenticated;

comment on function public.claim_my_message_storage_cleanup_jobs(integer, uuid) is
  'Claims only cleanup jobs created by the authenticated active user; worker receives object paths, never message content.';
