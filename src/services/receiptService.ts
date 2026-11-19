import { REALTIME_SUBSCRIBE_STATES, type RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import type { DeliveryStatus, MemberReceipt, Message } from '@/types';

/**
 * Confirmação de envio, entrega e leitura (as "listras" das mensagens)
 * e aviso de "você foi adicionado a um grupo".
 * Tudo depende do script 20261119120000; sem ele, as mensagens ficam com 1 listra.
 */

/** Data do banco (ISO) em milissegundos; vazio, "-infinity" ou inválida viram null. */
function toMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

const toIso = (value: string | null | undefined) => (toMs(value) === null ? null : value!);

type ReceiptRow = { user_id: string; joined_at: string; delivered_at: string | null; read_at: string | null };

/** Até onde cada um dos outros participantes recebeu e leu a conversa. */
export async function getConversationReceipts(conversationId: string): Promise<MemberReceipt[]> {
  const { data, error } = await getSupabase().rpc('get_conversation_receipts', { p_conversation_id: conversationId });
  if (error) throw error;
  return ((data ?? []) as ReceiptRow[]).map((row) => ({
    userId: row.user_id,
    joinedAt: row.joined_at,
    deliveredAt: toIso(row.delivered_at),
    readAt: toIso(row.read_at),
  }));
}

/** Avisa o servidor que as mensagens chegaram neste aparelho (2 listras para quem enviou). */
export async function markMessagesDelivered(): Promise<void> {
  const { error } = await getSupabase().rpc('mark_messages_delivered');
  if (error) throw error;
}

/**
 * Situação de uma mensagem minha:
 * lida quando todos que já estavam na conversa leram; entregue quando todos receberam.
 */
export function getDeliveryStatus(message: Message, receipts: MemberReceipt[] | null): DeliveryStatus {
  if (!receipts) return 'sent';
  const sentAt = toMs(message.createdAt);
  if (sentAt === null) return 'sent';
  // Quem entrou na conversa depois da mensagem não conta
  const waitingFor = receipts.filter((receipt) => (toMs(receipt.joinedAt) ?? 0) <= sentAt);
  if (waitingFor.length === 0) return 'sent';
  const reached = (value: string | null) => (toMs(value) ?? -Infinity) >= sentAt;
  if (waitingFor.every((receipt) => reached(receipt.readAt))) return 'read';
  if (waitingFor.every((receipt) => reached(receipt.deliveredAt) || reached(receipt.readAt))) return 'delivered';
  return 'sent';
}

type ReadsRow = {
  conversation_id: string;
  user_id: string;
  last_read_at: string | null;
  last_delivered_at: string | null;
};

let channelCounter = 0;

/**
 * Acompanha em tempo real as leituras/entregas de uma conversa.
 * onChange recebe a linha alterada; onSubscribed avisa quando (re)conectou (hora de recarregar).
 */
export function subscribeToReceipts(
  conversationId: string,
  onChange: (change: { userId: string; deliveredAt: string | null; readAt: string | null }) => void,
  onSubscribed: () => void,
): () => void {
  const supabase = getSupabase();
  channelCounter += 1;
  const channel: RealtimeChannel = supabase.channel(`leituras:${conversationId}:${channelCounter}`);
  channel
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'conversation_reads', filter: `conversation_id=eq.${conversationId}` },
      (payload) => {
        const row = payload.new as Partial<ReadsRow>;
        if (!row?.user_id) return;
        const readAt = toIso(row.last_read_at);
        const delivered = toIso(row.last_delivered_at);
        // Quem leu também recebeu
        const deliveredAt =
          readAt && (!delivered || Date.parse(readAt) > Date.parse(delivered)) ? readAt : delivered;
        onChange({ userId: row.user_id, deliveredAt, readAt });
      },
    )
    .subscribe((status) => {
      if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) onSubscribed();
    });
  return () => {
    void supabase.removeChannel(channel);
  };
}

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
  const channel = supabase.channel(`participacoes:${userId}:${channelCounter}`);
  const handle = (row: Partial<MembershipRow>) => {
    if (!row?.conversation_id || row.user_id !== userId || row.left_at) return;
    if (!row.added_by || row.added_by === userId) return; // eu mesmo criei
    const joinedAt = toMs(row.joined_at);
    if (joinedAt === null || Date.now() - joinedAt > 2 * 60 * 1000) return;
    onAdded({ conversationId: row.conversation_id, addedBy: row.added_by });
  };
  channel
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'conversation_members', filter: `user_id=eq.${userId}` },
      (payload) => handle(payload.new as Partial<MembershipRow>),
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'conversation_members', filter: `user_id=eq.${userId}` },
      (payload) => handle(payload.new as Partial<MembershipRow>),
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
