import { REALTIME_SUBSCRIBE_STATES, type RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

/** Linha da tabela messages como chega no evento de tempo real (sem o nome de quem enviou). */
export type MessageInsertEvent = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  deleted_at: string | null;
  // Fotos e áudios (podem faltar enquanto o script 20261109120000 não for aplicado)
  kind?: string | null;
  attachment_path?: string | null;
  attachment_mime?: string | null;
  attachment_size?: number | null;
  audio_duration_ms?: number | null;
  image_width?: number | null;
  image_height?: number | null;
  attachment_name?: string | null; // arquivos JPG/PDF (script 20261127130000)
};

export type MessageDeletionEvent = {
  id: string;
  conversation_id: string;
  deleted_at: string;
};

export type ChannelStatus = 'subscribed' | 'error' | 'closed';

type SubscribeOptions = {
  /** Sem conversa = todas as conversas acessíveis (o Supabase filtra pelas regras de acesso). */
  conversationId?: string;
  onInsert: (message: MessageInsertEvent) => void;
  onDelete: (message: MessageDeletionEvent) => void;
  onStatus: (status: ChannelStatus) => void;
};

let channelCounter = 0;

/**
 * Assina novas mensagens. Devolve a função que encerra a assinatura;
 * chame-a ao sair da tela (o hook faz isso automaticamente).
 */
export function subscribeToNewMessages({ conversationId, onInsert, onDelete, onStatus }: SubscribeOptions): () => void {
  const supabase = getSupabase();
  channelCounter += 1;
  const channel: RealtimeChannel = supabase.channel(`mensagens:${conversationId ?? 'todas'}:${channelCounter}`);

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        ...(conversationId ? { filter: `conversation_id=eq.${conversationId}` } : {}),
      },
      (payload) => {
        const row = payload.new as MessageInsertEvent;
        if (!row.deleted_at) onInsert(row);
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        ...(conversationId ? { filter: `conversation_id=eq.${conversationId}` } : {}),
      },
      (payload) => {
        const row = payload.new as MessageDeletionEvent;
        if (row.deleted_at) onDelete(row);
      },
    )
    .subscribe((status) => {
      if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) onStatus('subscribed');
      else if (status === REALTIME_SUBSCRIBE_STATES.CLOSED) onStatus('closed');
      else onStatus('error'); // CHANNEL_ERROR ou TIMED_OUT: o Supabase tenta reconectar sozinho
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

/** Encerra todas as assinaturas (usado ao sair da conta). */
export async function closeAllSubscriptions(): Promise<void> {
  await getSupabase().removeAllChannels();
}
