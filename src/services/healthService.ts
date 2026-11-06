import { getSupabase } from '@/lib/supabase';

/** Verifica se o app consegue falar com o Supabase. */
export async function checkSupabaseConnection(): Promise<{ hasSession: boolean }> {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  return { hasSession: data.session !== null };
}
