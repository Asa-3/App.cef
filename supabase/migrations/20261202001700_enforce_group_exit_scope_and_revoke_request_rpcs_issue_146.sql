-- Issue #146: enforce the approved group-exit scope and remove unused request-flow RPCs.
-- RF-GRP-017 / CA-GRP-020: Employees cannot voluntarily leave groups.
-- The PO decision DEC-REC-103-001 excludes conversation-request/approval flow from the current scope.

CREATE OR REPLACE FUNCTION public.leave_group(p_conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_me uuid := (SELECT auth.uid());
BEGIN
  -- is_admin_user() also verifies that the authenticated profile is active.
  IF v_me IS NULL OR NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Somente Administradores podem sair de grupos.' USING errcode = '42501';
  END IF;

  -- Serialize exit attempts for this group before checking its remaining administrators.
  PERFORM 1
  FROM public.conversations
  WHERE id = p_conversation_id AND type = 'group'
  FOR UPDATE;

  IF NOT FOUND OR NOT public.is_conversation_member(p_conversation_id) THEN
    RAISE EXCEPTION 'Grupo não encontrado.' USING errcode = '42501';
  END IF;

  -- Never promote a member implicitly. The last group administrator cannot leave
  -- until another administrator is explicitly assigned through the approved flow.
  IF NOT EXISTS (
    SELECT 1
    FROM public.conversation_members m
    JOIN public.profiles p ON p.id = m.user_id AND p.is_active AND p.role = 'admin_ti'
    WHERE m.conversation_id = p_conversation_id
      AND m.left_at IS NULL
      AND m.user_id <> v_me
      AND m.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Não é possível sair: o grupo precisa manter outro administrador ativo.'
      USING errcode = '23514';
  END IF;

  UPDATE public.conversation_members
  SET left_at = now(), role = 'member'
  WHERE conversation_id = p_conversation_id
    AND user_id = v_me
    AND left_at IS NULL;
END;
$function$;

-- The PO removed the request/accept/decline workflow from the current product scope.
-- No frontend caller exists; keep the functions for historical reconciliation but deny client execution.
REVOKE EXECUTE ON FUNCTION public.send_conversation_request(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.respond_to_conversation_request(uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cancel_conversation_request(uuid) FROM PUBLIC, anon, authenticated;
