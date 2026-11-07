import { getSupabase } from '@/lib/supabase';
import type { Conversation, ConversationType, Message } from '@/types';

const CONTEXT_SIZE = 25; // mensagens carregadas antes e depois da mensagem encontrada

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender: { full_name: string } | null;
};

const MESSAGE_COLUMNS = 'id, conversation_id, sender_id, body, created_at, sender:profiles(full_name)';

function toMessage(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: row.sender?.full_name ?? 'Colaborador',
    body: row.body,
    createdAt: row.created_at,
  };
}

/** Retorna a conversa, ou null se ela não existe ou o usuário não participa dela. */
export async function getConversation(conversationId: string): Promise<Conversation | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('conversations')
    .select('id, type')
    .eq('id', conversationId)
    .maybeSingle<{ id: string; type: ConversationType }>();
  if (error) throw error;
  if (!data) return null;

  const { data: title, error: titleError } = await supabase.rpc('conversation_display_title', {
    p_conversation_id: conversationId,
  });
  if (titleError) throw titleError;
  return { id: data.id, type: data.type, title: (title as string | null) ?? 'Conversa' };
}

export type MessagesWindow = {
  messages: Message[];
  /** false quando a mensagem pedida não existe mais ou não está acessível */
  targetFound: boolean;
};

/**
 * Carrega as mensagens em volta de uma mensagem (para abrir a conversa no ponto certo).
 * Sem mensagem alvo, carrega as mais recentes.
 */
export async function getMessagesAround(conversationId: string, targetMessageId?: string): Promise<MessagesWindow> {
  const supabase = getSupabase();
  const base = () => supabase.from('messages').select(MESSAGE_COLUMNS).eq('conversation_id', conversationId);

  let target: MessageRow | null = null;
  if (targetMessageId) {
    const { data, error } = await base().eq('id', targetMessageId).maybeSingle();
    if (error) throw error;
    target = data as unknown as MessageRow | null;
  }

  if (!target) {
    const { data, error } = await base().order('created_at', { ascending: false }).limit(CONTEXT_SIZE * 2);
    if (error) throw error;
    const messages = ((data ?? []) as unknown as MessageRow[]).reverse().map(toMessage);
    return { messages, targetFound: !targetMessageId };
  }

  const [before, after] = await Promise.all([
    base().lt('created_at', target.created_at).order('created_at', { ascending: false }).limit(CONTEXT_SIZE),
    base().gt('created_at', target.created_at).order('created_at', { ascending: true }).limit(CONTEXT_SIZE),
  ]);
  if (before.error) throw before.error;
  if (after.error) throw after.error;

  const rows = [
    ...((before.data ?? []) as unknown as MessageRow[]).reverse(),
    target,
    ...((after.data ?? []) as unknown as MessageRow[]),
  ];
  return { messages: rows.map(toMessage), targetFound: true };
}
