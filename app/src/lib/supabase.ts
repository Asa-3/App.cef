import {
  createClient,
  type SupabaseClient,
} from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '@/config/env';

/**
 * Tipo do link de e-mail que abriu o app ('recovery' = redefinir senha, 'invite' = convite).
 * Lido ANTES de criar o cliente, porque o Supabase limpa a URL ao processar o link.
 */
export const initialAuthLinkType: string | null = new URLSearchParams(
  window.location.hash.slice(1),
).get('type');

/** Erro vindo de um link de e-mail inválido ou expirado (ex.: #error_code=otp_expired). */
export const initialAuthLinkError: string | null = new URLSearchParams(
  window.location.hash.slice(1),
).get('error_code');

/** Cliente único do Supabase para todo o app. */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true, // mantém a sessão após fechar o app
        autoRefreshToken: true, // renova o token antes de expirar
        detectSessionInUrl: true, // processa links de convite e recuperação
        // 'implicit' permite abrir o link do e-mail em outro navegador/aparelho
        flowType: 'implicit',
      },
    })
  : null;

/** Use nos services: falha com mensagem clara se as variáveis de ambiente não foram configuradas. */
export function getSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis de ambiente.',
    );
  }
  return supabase;
}
