-- Issue #117 / DEC-INT-PO-132-001
-- Reconcile the temporary app_admins mechanism with the approved admin_ti role.
-- Disable administrative changes to other users' official names while preserving
-- historical profile_name_changes records and allowing permanent account deletion.
--
-- This migration is versioned for review only. It must not be applied until PO/DEV/SQA
-- approval and the required backup, reconciliation and rollback evidence are complete.

-- The app_admins table was an interim designation mechanism created by the unapproved
-- name-editing feature. Preserve its explicitly designated active users by mapping
-- them to the already-approved profiles.role value before removing the duplicate table.
do $$
begin
  if to_regclass('public.app_admins') is not null then
    update public.profiles p
       set role = 'admin_ti',
           updated_at = now()
      from public.app_admins a
     where a.user_id = p.id
       and p.is_active
       and p.role is distinct from 'admin_ti';
  end if;
end;
$$;

-- Replace the legacy audit policy with the approved admin_ti authorization function.
do $$
begin
  if to_regclass('public.profile_name_changes') is not null then
    execute 'alter table public.profile_name_changes enable row level security';
    execute 'drop policy if exists "Administradores veem trocas de nome" on public.profile_name_changes';
    execute 'create policy "Administradores veem trocas de nome" on public.profile_name_changes for select to authenticated using (public.is_admin_user())';
    execute 'revoke all on table public.profile_name_changes from public, anon, authenticated';
    execute 'grant select on table public.profile_name_changes to authenticated';
  end if;
end;
$$;

drop function if exists public.is_app_admin();

-- No role may continue changing another person's immutable official name.
drop function if exists public.admin_update_colleague_name(uuid, text);

-- Preserve the audit rows and their UUID identifiers, but remove the profile FKs
-- that would otherwise block permanent account deletion. Snapshot names before
-- unlinking the rows; old_name/new_name remain the event-time values.
do $$
begin
  if to_regclass('public.profile_name_changes') is not null then
    alter table public.profile_name_changes
      add column if not exists profile_name_snapshot text,
      add column if not exists changed_by_name_snapshot text;

    update public.profile_name_changes c
       set profile_name_snapshot = coalesce(
             c.profile_name_snapshot,
             c.new_name,
             (select p.full_name from public.profiles p where p.id = c.profile_id)
           ),
           changed_by_name_snapshot = coalesce(
             c.changed_by_name_snapshot,
             (select actor.full_name from public.profiles actor where actor.id = c.changed_by)
           )
     where c.profile_name_snapshot is null
        or c.changed_by_name_snapshot is null;

    alter table public.profile_name_changes
      drop constraint if exists profile_name_changes_profile_id_fkey,
      drop constraint if exists profile_name_changes_changed_by_fkey;

    comment on table public.profile_name_changes is
      'Legacy read-only audit history. Official-name changes by administrators are disabled; UUIDs and name snapshots are retained independently of profile deletion.';
    comment on column public.profile_name_changes.profile_name_snapshot is
      'Name snapshot for historical identification; old_name/new_name preserve the event transition.';
    comment on column public.profile_name_changes.changed_by_name_snapshot is
      'Best available actor-name snapshot at reconciliation time; changed_by UUID remains the stable historical identifier.';
  end if;
end;
$$;

-- Remove the now-redundant app_admins registry only after its active users have
-- been reconciled to profiles.role = admin_ti. Historical name-change rows remain.
drop table if exists public.app_admins;
