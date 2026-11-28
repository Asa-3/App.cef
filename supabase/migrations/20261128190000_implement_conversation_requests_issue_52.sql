-- Issue #52: private conversation request and approval workflow.
-- All state transitions are performed through narrowly scoped RPC functions.

CREATE TABLE IF NOT EXISTS public.conversation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  responded_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  cancelled_at timestamptz,
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE RESTRICT,
  CONSTRAINT conversation_requests_distinct_users
    CHECK (requester_id <> recipient_id),
  CONSTRAINT conversation_requests_state_timestamps
    CHECK (
      (status = 'pending' AND responded_at IS NULL AND responded_by IS NULL AND cancelled_at IS NULL AND conversation_id IS NULL)
      OR (status IN ('accepted', 'rejected') AND responded_at IS NOT NULL AND responded_by = recipient_id AND cancelled_at IS NULL)
      OR (status = 'cancelled' AND responded_at IS NULL AND responded_by IS NULL AND cancelled_at IS NOT NULL AND conversation_id IS NULL)
    ),
  CONSTRAINT conversation_requests_accepted_conversation
    CHECK ((status = 'accepted') = (conversation_id IS NOT NULL))
);

COMMENT ON TABLE public.conversation_requests IS
  'Solicitações de conversa direta. Escritas somente por RPCs autenticadas; leitura limitada aos dois participantes.';

CREATE INDEX IF NOT EXISTS conversation_requests_requester_created_idx
  ON public.conversation_requests (requester_id, created_at DESC);

CREATE INDEX IF NOT EXISTS conversation_requests_recipient_created_idx
  ON public.conversation_requests (recipient_id, created_at DESC);

-- One pending request per pair, regardless of direction.
CREATE UNIQUE INDEX IF NOT EXISTS conversation_requests_one_pending_pair_uidx
  ON public.conversation_requests (
    LEAST(requester_id, recipient_id),
    GREATEST(requester_id, recipient_id)
  )
  WHERE status = 'pending';

ALTER TABLE public.conversation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants read their conversation requests" ON public.conversation_requests;
CREATE POLICY "Participants read their conversation requests"
  ON public.conversation_requests
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_user()
    AND ((SELECT auth.uid()) = requester_id OR (SELECT auth.uid()) = recipient_id)
  );

REVOKE ALL PRIVILEGES ON TABLE public.conversation_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.conversation_requests TO authenticated;

CREATE OR REPLACE FUNCTION public.send_conversation_request(p_recipient_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_me uuid := (SELECT auth.uid());
  v_request_id uuid;
  v_pair_key text;
BEGIN
  IF v_me IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Acesso não permitido.' USING errcode = '42501';
  END IF;

  IF p_recipient_id IS NULL OR p_recipient_id = v_me THEN
    RAISE EXCEPTION 'Selecione outro colaborador.' USING errcode = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = p_recipient_id AND p.is_active
  ) THEN
    RAISE EXCEPTION 'Colaborador não encontrado ou desativado.' USING errcode = '22023';
  END IF;

  v_pair_key := LEAST(v_me, p_recipient_id)::text || ':' || GREATEST(v_me, p_recipient_id)::text;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key, 0));

  IF EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.type = 'direct'
      AND EXISTS (
        SELECT 1 FROM public.conversation_members m
        WHERE m.conversation_id = c.id AND m.user_id = v_me AND m.left_at IS NULL
      )
      AND EXISTS (
        SELECT 1 FROM public.conversation_members m
        WHERE m.conversation_id = c.id AND m.user_id = p_recipient_id AND m.left_at IS NULL
      )
      AND (
        SELECT count(*) FROM public.conversation_members m
        WHERE m.conversation_id = c.id AND m.left_at IS NULL
      ) = 2
  ) THEN
    RAISE EXCEPTION 'Já existe uma conversa direta com este colaborador.' USING errcode = '23505';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.conversation_requests r
    WHERE r.status = 'pending'
      AND LEAST(r.requester_id, r.recipient_id) = LEAST(v_me, p_recipient_id)
      AND GREATEST(r.requester_id, r.recipient_id) = GREATEST(v_me, p_recipient_id)
  ) THEN
    RAISE EXCEPTION 'Já existe uma solicitação pendente entre vocês.' USING errcode = '23505';
  END IF;

  INSERT INTO public.conversation_requests (requester_id, recipient_id)
  VALUES (v_me, p_recipient_id)
  RETURNING id INTO v_request_id;

  RETURN v_request_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.respond_to_conversation_request(
  p_request_id uuid,
  p_accept boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_me uuid := (SELECT auth.uid());
  v_request public.conversation_requests%ROWTYPE;
  v_conversation_id uuid;
  v_pair_key text;
BEGIN
  IF v_me IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Acesso não permitido.' USING errcode = '42501';
  END IF;
  IF p_request_id IS NULL OR p_accept IS NULL THEN
    RAISE EXCEPTION 'Solicitação ou decisão inválida.' USING errcode = '22023';
  END IF;

  SELECT * INTO v_request
  FROM public.conversation_requests r
  WHERE r.id = p_request_id
  FOR UPDATE;

  IF NOT FOUND OR v_request.recipient_id <> v_me THEN
    RAISE EXCEPTION 'Solicitação não encontrada.' USING errcode = '42501';
  END IF;
  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Esta solicitação já foi respondida ou cancelada.' USING errcode = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = v_request.requester_id AND p.is_active
  ) THEN
    RAISE EXCEPTION 'O solicitante não está mais ativo.' USING errcode = '22023';
  END IF;

  v_pair_key := LEAST(v_request.requester_id, v_request.recipient_id)::text
    || ':' || GREATEST(v_request.requester_id, v_request.recipient_id)::text;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key, 0));

  IF p_accept THEN
    SELECT c.id INTO v_conversation_id
    FROM public.conversations c
    WHERE c.type = 'direct'
      AND EXISTS (
        SELECT 1 FROM public.conversation_members m
        WHERE m.conversation_id = c.id
          AND m.user_id = v_request.requester_id
          AND m.left_at IS NULL
      )
      AND EXISTS (
        SELECT 1 FROM public.conversation_members m
        WHERE m.conversation_id = c.id
          AND m.user_id = v_request.recipient_id
          AND m.left_at IS NULL
      )
      AND (
        SELECT count(*) FROM public.conversation_members m
        WHERE m.conversation_id = c.id AND m.left_at IS NULL
      ) = 2
    ORDER BY c.created_at
    LIMIT 1;

    IF v_conversation_id IS NULL THEN
      INSERT INTO public.conversations (type, created_by)
      VALUES ('direct', v_request.requester_id)
      RETURNING id INTO v_conversation_id;

      INSERT INTO public.conversation_members (conversation_id, user_id, role, added_by)
      VALUES
        (v_conversation_id, v_request.requester_id, 'member', v_request.requester_id),
        (v_conversation_id, v_request.recipient_id, 'member', v_request.requester_id);
    END IF;

    UPDATE public.conversation_requests
    SET status = 'accepted',
        responded_at = now(),
        responded_by = v_me,
        conversation_id = v_conversation_id
    WHERE id = p_request_id;
  ELSE
    UPDATE public.conversation_requests
    SET status = 'rejected',
        responded_at = now(),
        responded_by = v_me
    WHERE id = p_request_id;
  END IF;

  RETURN v_conversation_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_conversation_request(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_me uuid := (SELECT auth.uid());
BEGIN
  IF v_me IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Acesso não permitido.' USING errcode = '42501';
  END IF;
  IF p_request_id IS NULL THEN
    RAISE EXCEPTION 'Solicitação inválida.' USING errcode = '22023';
  END IF;

  UPDATE public.conversation_requests
  SET status = 'cancelled',
      cancelled_at = now()
  WHERE id = p_request_id
    AND requester_id = v_me
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitação pendente não encontrada ou sem permissão para cancelar.' USING errcode = '42501';
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.send_conversation_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_conversation_request(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.respond_to_conversation_request(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_conversation_request(uuid, boolean) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.cancel_conversation_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_conversation_request(uuid) TO authenticated;

-- Prevent the legacy RPC from bypassing the approval flow when it exists.
DO $revoke_legacy$
BEGIN
  IF to_regprocedure('public.start_direct_conversation(uuid)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.start_direct_conversation(uuid) FROM PUBLIC, anon, authenticated;
  END IF;
END
$revoke_legacy$;
