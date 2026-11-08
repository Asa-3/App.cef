import { getSupabase } from '@/lib/supabase';

/**
 * Notificações push (avisos com o app fechado).
 * Fluxo: permissão do navegador -> service worker -> chave pública (servidor)
 * -> inscrição do aparelho -> registro no banco (save_push_subscription).
 */

export type PushStatus =
  | 'unsupported' // navegador sem suporte
  | 'ios-needs-install' // iPhone/iPad: precisa instalar na tela inicial
  | 'denied' // pessoa bloqueou nas configurações do navegador
  | 'off' // dá para ativar
  | 'on'; // ativado neste aparelho

const SW_URL = '/sw.js';

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** Registra o service worker (chamado ao abrir o app). Falha silenciosa: o app funciona sem ele. */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register(SW_URL, { scope: '/' });
  } catch {
    return null;
  }
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  return (await navigator.serviceWorker.getRegistration('/')) ?? (await registerServiceWorker());
}

export async function getPushStatus(): Promise<PushStatus> {
  if (isIos() && !isStandalone()) return 'ios-needs-install';
  if (!isPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const registration = await getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  return subscription && Notification.permission === 'granted' ? 'on' : 'off';
}

function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

async function getPublicKey(): Promise<string> {
  const { data, error } = await getSupabase().functions.invoke<{ publicKey?: string }>('send-push', {
    body: { action: 'public-key' },
  });
  if (error || !data?.publicKey) throw new PushSetupError();
  return data.publicKey;
}

/** O servidor de notificações ainda não foi publicado/configurado. */
export class PushSetupError extends Error {
  constructor() {
    super('As notificações ainda não foram ativadas no servidor. Avise a equipe de TI.');
    this.name = 'PushSetupError';
  }
}

/** Pede permissão e registra este aparelho. Deve ser chamado a partir de um toque (exigência dos navegadores). */
export async function enablePush(): Promise<PushStatus> {
  const status = await getPushStatus();
  if (status === 'unsupported' || status === 'ios-needs-install' || status === 'denied') return status;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const registration = await getRegistration();
  if (!registration) throw new Error('Não foi possível preparar as notificações neste navegador.');
  await navigator.serviceWorker.ready;

  const publicKey = await getPublicKey();
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToUint8Array(publicKey),
    });
  }

  const json = subscription.toJSON();
  const { error } = await getSupabase().rpc('save_push_subscription', {
    p_endpoint: json.endpoint,
    p_p256dh: json.keys?.p256dh,
    p_auth: json.keys?.auth,
    p_user_agent: navigator.userAgent,
  });
  if (error) {
    if (error.code === 'PGRST202') throw new PushSetupError();
    throw error;
  }
  return 'on';
}

/** Desliga as notificações neste aparelho (também usado ao sair da conta). */
export async function disablePush(): Promise<void> {
  const registration = await getRegistration().catch(() => null);
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  // Primeiro remove do banco (enquanto ainda está logado), depois do navegador
  await getSupabase()
    .rpc('delete_push_subscription', { p_endpoint: subscription.endpoint })
    .then(
      () => undefined,
      () => undefined,
    );
  await subscription.unsubscribe().catch(() => undefined);
}

/** Atualiza o número no ícone do app instalado (onde o aparelho permite). */
export function setAppBadge(count: number): void {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  if (count > 0) nav.setAppBadge?.(count).catch(() => undefined);
  else nav.clearAppBadge?.().catch(() => undefined);
}
