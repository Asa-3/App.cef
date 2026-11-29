-- Issue #97: lightweight audit log for administrative actions.
-- Keep only metadata (actor, timestamp, event, target and outcome); never message content.
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  event_type text not null,
  target_type text not null,
  target_id text,
  result text not null default 'success',
  created_at timestamptz not null default now()
);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists "Administrators read audit log" on public.admin_audit_log;
create policy "Administrators read audit log"
on public.admin_audit_log for select to authenticated
using (public.is_admin_user());

create or replace function public.capture_admin_audit_event()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare
  v_event text;
  v_target_type text;
  v_target_id text;
  v_conversation_type text;
  v_conversation_id uuid;
  v_user_id uuid;
  v_profile_id uuid;
begin
  if tg_table_name = 'profiles' then
    v_profile_id := case when tg_op='DELETE' then old.id else new.id end;
    v_event := case when tg_op='INSERT' then 'account_created' else 'account_deleted' end;
    v_target_type := 'account'; v_target_id := v_profile_id::text;
  elsif tg_table_name = 'conversations' then
    v_conversation_type := case when tg_op='DELETE' then old.type else new.type end;
    if v_conversation_type <> 'group' then
      if tg_op='DELETE' then return old; else return new; end if;
    end if;
    v_conversation_id := case when tg_op='DELETE' then old.id else new.id end;
    v_event := case when tg_op='INSERT' then 'group_created' else 'group_deleted' end;
    v_target_type := 'group'; v_target_id := v_conversation_id::text;
  elsif tg_table_name = 'conversation_members' then
    v_conversation_id := case when tg_op='DELETE' then old.conversation_id else new.conversation_id end;
    v_user_id := case when tg_op='DELETE' then old.user_id else new.user_id end;
    v_event := case when tg_op='INSERT' then 'member_added' when tg_op='DELETE' then 'member_removed' else 'member_changed' end;
    v_target_type := 'group_membership';
    v_target_id := v_conversation_id::text || ':' || v_user_id::text;
  elsif tg_table_name = 'messages' then
    if tg_op <> 'UPDATE' or old.deleted_at is not null or new.deleted_at is null then return new; end if;
    v_event := 'message_deleted'; v_target_type := 'message'; v_target_id := new.id::text;
  else
    if tg_op='DELETE' then return old; else return new; end if;
  end if;
  insert into public.admin_audit_log(actor_id,event_type,target_type,target_id,result)
  values (auth.uid(),v_event,v_target_type,v_target_id,'success');
  if tg_op='DELETE' then return old; else return new; end if;
end;
$function$;
revoke all on function public.capture_admin_audit_event() from public,anon,authenticated;

drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after insert or delete on public.profiles
for each row execute function public.capture_admin_audit_event();
drop trigger if exists audit_groups on public.conversations;
create trigger audit_groups after insert or delete on public.conversations
for each row execute function public.capture_admin_audit_event();
drop trigger if exists audit_group_members on public.conversation_members;
create trigger audit_group_members after insert or update or delete on public.conversation_members
for each row execute function public.capture_admin_audit_event();
drop trigger if exists audit_message_soft_delete on public.messages;
create trigger audit_message_soft_delete after update of deleted_at on public.messages
for each row execute function public.capture_admin_audit_event();
