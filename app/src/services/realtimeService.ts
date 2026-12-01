import type { RealtimePostgresInsertPayload } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

export type MessageInsertEvent = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  deleted_at: string | null;
  [key: string]: unknown;
};

export type RealtimeSubscriptionStatus = 'subscribed' | 'closed' | 'error';

type SubscribeToMessagesOptions = {
  conversationId?: string;
  onInsert: (message: MessageInsertEvent) => void;
  onStatus: (status: RealtimeSubscriptionStatus) => void;
};

let subscriptionSequence = 0;

/** Inscreve-se em INSERTs de mensagens; mensagens já apagadas são ignoradas. */
export function subscribeToMessages({
  conversationId,
  onInsert,
  onStatus,
}: SubscribeToMessagesOptions): () => void {
  const supabase = getSupabase();
  subscriptionSequence += 1;

  const channel = supabase
    .channel(`mensagens:${conversationId ?? 'todas'}:${subscriptionSequence}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        ...(conversationId
          ? { filter: `conversation_id=eq.${conversationId}` }
          : {}),
      },
      (payload: RealtimePostgresInsertPayload<Record<string, unknown>>) => {
        const message = payload.new as MessageInsertEvent;
        if (!message.deleted_at) onInsert(message);
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onStatus('subscribed');
      else if (status === 'CLOSED') onStatus('closed');
      else onStatus('error');
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

/** Encerra todos os canais realtime (usado ao sair da conta). */
export async function closeAllSubscriptions(): Promise<void> {
  await getSupabase().removeAllChannels();
}
