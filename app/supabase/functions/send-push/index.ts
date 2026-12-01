// App.cef: função de envio de notificações push (Supabase Edge Function "send-push").
//
// Dois usos:
//  1. Banco -> função, a cada mensagem nova: { message_id }, com o cabeçalho
//     x-push-secret (senha interna gerada no banco). Envia para os aparelhos
//     dos outros participantes.
//  2. App -> função: { action: "public-key" }, com o login do usuário.
//     Devolve a chave pública para o aparelho se registrar.
//     Na primeira vez, gera as chaves de envio (VAPID) e guarda no banco.
//
// Publicada com verify_jwt = false porque o banco chama sem login; por isso
// cada uso confere a própria autorização (senha interna ou login válido).

import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ALLOWED_ORIGINS = new Set(['https://app-cef.vercel.app', 'https://app-cef-appcef.vercel.app']);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = ALLOWED_ORIGINS.has(origin) || /^https:\/\/app-[a-z0-9-]+-appcef\.vercel\.app$/.test(origin);
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'https://app-cef.vercel.app',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  });
}

/** Comparação em tempo constante (não revela a senha por tempo de resposta). */
function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  if (x.length !== y.length || x.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

type Settings = {
  webhook_secret: string;
  vapid_public_key: string | null;
  vapid_private_key: string | null;
  vapid_subject: string;
};

async function loadSettings(): Promise<Settings> {
  const { data, error } = await supabase.rpc('push_get_settings').single<Settings>();
  if (error || !data) throw new Error('Configuração de push não encontrada. Rode o script 20261107180000 no banco.');
  return data;
}

/** Garante as chaves de envio. Geradas uma única vez, aqui no servidor. */
async function ensureVapid(settings: Settings): Promise<Settings> {
  if (settings.vapid_public_key && settings.vapid_private_key) return settings;
  const keys = webpush.generateVAPIDKeys();
  const { error } = await supabase.rpc('push_store_vapid', { p_public: keys.publicKey, p_private: keys.privateKey });
  if (error) throw error;
  return loadSettings(); // relê: se duas chamadas gerarem ao mesmo tempo, vale a primeira gravada
}

type PayloadRow = {
  endpoint: string;
  p256dh: string;
  auth_key: string;
  conversation_id: string;
  title: string;
  body: string;
};

async function sendForMessage(messageId: string, settings: Settings): Promise<{ sent: number; removed: number }> {
  const { data, error } = await supabase.rpc('push_message_payload', { p_message_id: messageId });
  if (error) throw error;
  const rows = (data ?? []) as PayloadRow[];
  if (rows.length === 0) return { sent: 0, removed: 0 };

  webpush.setVapidDetails(settings.vapid_subject, settings.vapid_public_key!, settings.vapid_private_key!);

  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    rows.map(async (row) => {
      const payload = JSON.stringify({
        title: row.title,
        body: row.body,
        url: `/conversas/${row.conversation_id}`,
        tag: `conversa-${row.conversation_id}`,
      });
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth_key } },
          payload,
          { TTL: 60 * 60, urgency: 'high' },
        );
        sent += 1;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(row.endpoint); // aparelho não existe mais
      }
    }),
  );

  if (gone.length > 0) await supabase.rpc('push_remove_subscriptions', { p_endpoints: gone });
  return { sent, removed: gone.length };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, 405, { error: 'Método não permitido' });

  let body: { message_id?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { error: 'Pedido inválido' });
  }

  try {
    const settings = await loadSettings();

    // 1) Chamada do banco: mensagem nova
    if (typeof body.message_id === 'string') {
      if (!safeEqual(req.headers.get('x-push-secret') ?? '', settings.webhook_secret)) {
        return json(req, 401, { error: 'Não autorizado' });
      }
      if (!/^[0-9a-f-]{36}$/.test(body.message_id)) return json(req, 400, { error: 'Mensagem inválida' });
      const ready = await ensureVapid(settings);
      return json(req, 200, await sendForMessage(body.message_id, ready));
    }

    // 2) Chamada do app: chave pública (exige login de colaborador ativo)
    if (body.action === 'public-key') {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData.user) return json(req, 401, { error: 'Não autorizado' });
      const { data: profile } = await supabase.from('profiles').select('is_active').eq('id', userData.user.id).maybeSingle();
      if (!profile?.is_active) return json(req, 403, { error: 'Acesso não permitido' });

      const ready = await ensureVapid(settings);
      return json(req, 200, { publicKey: ready.vapid_public_key });
    }

    return json(req, 400, { error: 'Pedido inválido' });
  } catch (err) {
    console.error('send-push', err);
    return json(req, 500, { error: 'Falha ao processar' });
  }
});
