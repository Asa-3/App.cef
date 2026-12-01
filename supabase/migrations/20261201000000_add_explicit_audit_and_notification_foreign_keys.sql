-- Issue #89: add only explicit, non-polymorphic references.
-- Audit actor IDs intentionally remain historical UUID snapshots without FKs:
-- deleting a profile must not erase or invalidate the identity recorded in audit history.
-- target_id fields are polymorphic and intentionally have no generic FK.

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_actor_id_fkey
  FOREIGN KEY (actor_id)
  REFERENCES public.profiles(id)
  ON DELETE SET NULL
  NOT VALID;

ALTER TABLE public.notifications
  VALIDATE CONSTRAINT notifications_actor_id_fkey;

ALTER TABLE public.admin_audit_logs
  ADD CONSTRAINT admin_audit_logs_conversation_id_fkey
  FOREIGN KEY (conversation_id)
  REFERENCES public.conversations(id)
  ON DELETE SET NULL
  NOT VALID;

ALTER TABLE public.admin_audit_logs
  VALIDATE CONSTRAINT admin_audit_logs_conversation_id_fkey;
