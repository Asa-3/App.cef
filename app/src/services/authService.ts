import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import { ROUTES } from '@/app/routes';
import { disablePush } from './pushService';

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
}

/** Encerra notificações e canais em tempo real antes de limpar a sessão. */
export async function signOut(): Promise<void> {
  await disablePush().catch(() => undefined);
  await getSupabase().removeAllChannels();
  const { error } = await getSupabase().auth.signOut();
  if (error) throw error;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}${ROUTES.resetPassword}`,
  });
  if (error) throw error;
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw error;
}

export async function getCurrentSession(): Promise<Session | null> {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const {
    data: { subscription },
  } = getSupabase().auth.onAuthStateChange(callback);
  return () => subscription.unsubscribe();
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos. Confira e tente novamente.',
  email_not_confirmed:
    'Seu acesso ainda não foi ativado. Abra o convite enviado para o seu e-mail.',
  user_banned: 'Seu acesso está desativado. Procure a equipe de TI.',
  user_not_found: 'E-mail ou senha incorretos. Confira e tente novamente.',
  over_request_rate_limit:
    'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.',
  over_email_send_rate_limit:
    'Muitos e-mails enviados. Aguarde alguns minutos antes de pedir outro.',
  weak_password:
    'Senha fraca. Use pelo menos 8 caracteres, com letras e números.',
  same_password: 'A nova senha precisa ser diferente da atual.',
  session_not_found: 'Sua sessão expirou. Entre novamente.',
  session_expired: 'Sua sessão expirou. Entre novamente.',
  otp_expired: 'Este link expirou ou já foi usado. Peça um novo link.',
  signup_disabled: 'O cadastro é feito pela equipe de TI.',
};

export function getAuthErrorMessage(error: unknown): string {
  const authError = error as {
    code?: string;
    name?: string;
    message?: string;
  };

  if (authError?.code && AUTH_ERROR_MESSAGES[authError.code]) {
    return AUTH_ERROR_MESSAGES[authError.code];
  }

  if (
    authError?.name === 'AuthRetryableFetchError' ||
    authError?.message === 'Failed to fetch' ||
    !navigator.onLine
  ) {
    return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
  }

  if (authError?.message?.startsWith('Supabase não configurado')) {
    return authError.message;
  }

  return 'Não foi possível concluir agora. Tente novamente em instantes.';
}
