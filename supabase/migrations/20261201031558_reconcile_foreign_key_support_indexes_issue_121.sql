-- Reconcile all foreign-key support indexes for issue #121.
-- IF NOT EXISTS preserves indexes already present in production.
-- Covers all foreign keys reported by Supabase Performance Advisor at reconciliation time.
create index if not exists idx_conversation_members_added_by on public.conversation_members(added_by);
create index if not exists idx_conversation_requests_conversation_id on public.conversation_requests(conversation_id);
create index if not exists idx_conversation_requests_responded_by on public.conversation_requests(responded_by);
create index if not exists idx_conversations_created_by on public.conversations(created_by);
create index if not exists idx_messages_sender_id on public.messages(sender_id);
create index if not exists idx_notifications_conversation_id on public.notifications(conversation_id);
create index if not exists idx_notifications_message_id on public.notifications(message_id);
create index if not exists idx_contact_nicknames_contact_id on public.contact_nicknames(contact_id);
create index if not exists idx_profile_name_changes_changed_by on public.profile_name_changes(changed_by);
create index if not exists idx_admin_audit_logs_conversation_id on public.admin_audit_logs(conversation_id);
create index if not exists idx_notifications_actor_id on public.notifications(actor_id);
