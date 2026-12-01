import { getSupabase } from '@/lib/supabase';

/**
 * Aviso de "você foi adicionado a um grupo".
 * A confirmação de entrega e leitura (as "listras") não é usada.
 */

/** Data do banco (ISO) em milissegundos; vazio, "-infinity" ou inválida viram null. */
function toMs(value: string | null | undefined): number | null {
  if (!value || value === '-infinity') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

let channelCounter = 0;

type MembershipRow = {
  conversation_id: string;
  user_id: string;
  joined_at: string;
  left_at: string | null;
  added_by: string | null;
};

/**
 * Avisa quando outra pessoa me adiciona a uma conversa (grupo novo ou grupo que eu tinha saído).
 * Mudanças de papel (virar administrador) não contam: só entradas recentes.
 */
export function subscribeToMyMemberships(
  userId: string,
  onAdded: (event: { conversationId: string; addedBy: string }) => void,
): () => void {
  const supabase = getSupabase();
  channelCounter += 1;
  const channel = supabase.channel(
    `participacoes:${userId}:${channelCounter}`,
  );

  const handle = (row: Partial<MembershipRow>) => {
    if (
      row.user_id !== userId ||
      !row.conversation_id ||
      !row.joined_at ||
      row.left_at
    ) {
      return;
    }

    const joinedAt = toMs(row.joined_at);
    if (joinedAt === null || Date.now() - joinedAt > 30_000) return;
    if (!row.added_by || row.added_by === userId) return;

    onAdded({
      conversationId: row.conversation_id,
      addedBy: row.added_by,
    });
  };

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'conversation_members',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => handle(payload.new as Partial<MembershipRow>),
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'conversation_members',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => handle(payload.new as Partial<MembershipRow>),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
