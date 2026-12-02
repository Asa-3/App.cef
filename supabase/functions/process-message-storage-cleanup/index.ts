import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type CleanupJob = {
  job_id: string;
  bucket_id: 'chat-media' | 'message-attachments';
  object_path: string;
  attempts: number;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  const authorization = request.headers.get('Authorization');
  if (!authorization) return json({ error: 'Sessão obrigatória.' }, 401);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceRoleKey) {
    return json({ error: 'Configuração do worker indisponível.' }, 500);
  }

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return json({ error: 'Sessão inválida.' }, 401);

  let messageId: string | null = null;
  try {
    const body = await request.json();
    if (typeof body?.messageId === 'string' && body.messageId.length > 0) messageId = body.messageId;
  } catch {
    // Empty body means retry the caller's eligible pending jobs.
  }

  const { data: jobs, error: claimError } = await userClient.rpc('claim_my_message_storage_cleanup_jobs', {
    p_limit: 10,
    p_message_id: messageId,
  });
  if (claimError) return json({ error: 'Não foi possível reservar a fila de limpeza.' }, 500);

  const adminClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let processed = 0;
  let failed = 0;

  for (const job of (jobs ?? []) as CleanupJob[]) {
    const { error: storageError } = await adminClient.storage
      .from(job.bucket_id)
      .remove([job.object_path]);

    // A remoção repetida é idempotente: um objeto que já não existe conta como limpo.
    const missingObject = storageError && (
      String((storageError as { statusCode?: string }).statusCode ?? '') === '404'
      || /not found|does not exist/i.test(storageError.message)
    );

    if (!storageError || missingObject) {
      const { error: finishError } = await adminClient
        .from('message_storage_cleanup_jobs')
        .update({ status: 'completed', completed_at: new Date().toISOString(), updated_at: new Date().toISOString(), last_error: null })
        .eq('id', job.job_id);
      if (finishError) failed += 1;
      else processed += 1;
      continue;
    }

    failed += 1;
    const delayMs = Math.min(60 * 60 * 1000, 30_000 * 2 ** Math.min(Math.max(job.attempts - 1, 0), 7));
    const safeError = `Storage error ${String((storageError as { statusCode?: string }).statusCode ?? 'unknown')}: ${storageError.message.slice(0, 160)}`;
    await adminClient
      .from('message_storage_cleanup_jobs')
      .update({
        status: 'failed',
        next_attempt_at: new Date(Date.now() + delayMs).toISOString(),
        updated_at: new Date().toISOString(),
        last_error: safeError,
      })
      .eq('id', job.job_id);
  }

  const { count: pending } = await adminClient
    .from('message_storage_cleanup_jobs')
    .select('id', { count: 'exact', head: true })
    .eq('actor_id', authData.user.id)
    .neq('status', 'completed');

  return json({ processed, failed, pending: pending ?? 0 });
});
