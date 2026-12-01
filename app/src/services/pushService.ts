import { getSupabase } from '@/lib/supabase';

/**
 * Notificações push (avisos com o app fechado).
 * Fluxo: permissão do navegador -> service worker -> chave pública (servidor)
 * -> inscrição do aparelho -> registro no banco (save_push_subscription).
 */
export type PushStatus =
  | 'unsupported'
  | 'ios-needs-install'
  | 'denied'
  | 'off'
  | 'on';

const SW_URL = '/sw.js';

function isIos(): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isPushSupported(): boolean {
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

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
  return (
    (await navigator.serviceWorker.getRegistration('/')) ??
    (await registerServiceWorker())
  );
}

export async function getPushStatus(): Promise<PushStatus> {
  if (isIos() && !isStandalone()) return 'ios-needs-install';
  if (!isPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';

  const subscription = await (await getRegistration())?.pushManager.getSubscription();
  return subscription && Notification.permission === 'granted' ? 'on' : 'off';
}

function base64UrlToBytes(value: string): ArrayBuffer {
  const normalized = (value + '='.repeat((4 - (value.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer as ArrayBuffer;
}

async function getPublicKey(): Promise<string> {
  const { data, error } = await getSupabase().functions.invoke('send-push', {
    body: { action: 'public-key' },
  });
  if (error || !data?.publicKey) throw new PushSetupError();
  return data.publicKey;
}

export class PushSetupError extends Error {
  constructor() {
    super('As notificações ainda não foram ativadas no servidor. Avise a equipe de TI.');
    this.name = 'PushSetupError';
  }
}

export async function enablePush(): Promise<PushStatus> {
  const current = await getPushStatus();
  if (
    current === 'unsupported' ||
    current === 'ios-needs-install' ||
    current === 'denied'
  ) {
    return current;
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return permission === 'denied' ? 'denied' : 'off';
  }

  const registration = await getRegistration();
  if (!registration) {
    throw new Error('Não foi possível preparar as notificações neste navegador.');
  }

  await navigator.serviceWorker.ready;
  const publicKey = await getPublicKey();
  let subscription = await registration.pushManager.getSubscription();
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64UrlToBytes(publicKey),
  });

  const json = subscription.toJSON();
  const { error } = await getSupabase().rpc('save_push_subscription', {
    p_endpoint: json.endpoint,
    p_p256dh: json.keys?.p256dh,
    p_auth: json.keys?.auth,
    p_user_agent: navigator.userAgent,
  });
  if (error) {
    throw error.code === 'PGRST202' ? new PushSetupError() : error;
  }

  return 'on';
}

export async function disablePush(): Promise<void> {
  const subscription = await (await getRegistration().catch(() => null))
    ?.pushManager.getSubscription();
  if (!subscription) return;

  await getSupabase()
    .rpc('delete_push_subscription', { p_endpoint: subscription.endpoint })
    .then(
      () => undefined,
      () => undefined,
    );
  await subscription.unsubscribe().catch(() => undefined);
}

export function setAppBadge(count: number): void {
  const nav = navigator as Navigator & {
    setAppBadge?: (value?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  if (count > 0) {
    void nav.setAppBadge?.(count).catch(() => undefined);
  } else {
    void nav.clearAppBadge?.().catch(() => undefined);
  }
}
