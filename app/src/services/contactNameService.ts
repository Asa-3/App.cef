import { getSupabase } from '@/lib/supabase';

export const CONTACT_NAME_MAX = 60;

/** Nomes que EU dei aos meus contatos (só eu vejo). Sem o script no banco: lista vazia. */
export async function listMyContactNames(): Promise<Map<string, string>> {
  const { data, error } = await getSupabase().from('contact_nicknames').select('contact_id, nickname');
  if (error) {
    // Tabela ainda não existe (script 20261130120000 não aplicado): segue com os nomes oficiais
    if (error.code === '42P01' || error.code === 'PGRST205') return new Map();
    throw error;
  }
  return new Map(((data ?? []) as Array<{ contact_id: string; nickname: string }>).map((row) => [row.contact_id, row.nickname]));
}

/** Salva o nome do contato. Vazio apaga e volta ao nome oficial. Devolve o nome salvo (ou null). */
export async function saveContactName(contactId: string, name: string): Promise<string | null> {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length > CONTACT_NAME_MAX) throw new Error(`O nome do contato pode ter no máximo ${CONTACT_NAME_MAX} caracteres.`);
  const { data, error } = await getSupabase().rpc('set_contact_nickname', { p_contact_id: contactId, p_nickname: clean || null });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export function getContactNameErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string } | undefined;
  if (err instanceof Error && !('code' in err)) return err.message;
  if ((err?.code === '22023' || err?.code === '42501') && err.message) return err.message;
  if (err?.code === 'PGRST202') return 'O nome dos contatos ainda não foi ativado no servidor. Avise a equipe de TI.';
  if (!navigator.onLine || err?.message === 'Failed to fetch') return 'Sem conexão com a internet. Tente novamente.';
  return 'Não foi possível salvar agora. Tente novamente em instantes.';
}
