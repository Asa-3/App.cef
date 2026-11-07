import { getSupabase } from '@/lib/supabase';
import type { Conversation, ConversationSummary, ConversationType, Message } from '@/types';

const CONTEXT_SIZE = 25; // mensagens carregadas antes e depois da mensagem encontrada
const CATCH_UP_LIMIT = 200; // máximo de mensagens recuperadas de uma vez após reconectar
export const MESSAGE_MAX_LENGTH = 4000;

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

/**
 * Junta listas de mensagens sem repetir (o mesmo id pode chegar pela API e pelo tempo real)
 * e mantém a ordem cronológica.
 */
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  if (incoming.length === 0) return current;
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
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

function messagesQuery(conversationId: string) {
  return getSupabase().from('messages').select(MESSAGE_COLUMNS).eq('conversation_id', conversationId);
}

/**
 * Carrega as mensagens em volta de uma mensagem (para abrir a conversa no ponto certo).
 * Sem mensagem alvo, carrega as mais recentes.
 */
export async function getMessagesAround(conversationId: string, targetMessageId?: string): Promise<MessagesWindow> {
  let target: MessageRow | null = null;
  if (targetMessageId) {
    const { data, error } = await messagesQuery(conversationId).eq('id', targetMessageId).maybeSingle();
    if (error) throw error;
    target = data as unknown as MessageRow | null;
  }

  if (!target) {
    const { data, error } = await messagesQuery(conversationId)
      .order('created_at', { ascending: false })
      .limit(CONTEXT_SIZE * 2);
    if (error) throw error;
    const messages = ((data ?? []) as unknown as MessageRow[]).reverse().map(toMessage);
    return { messages, targetFound: !targetMessageId };
  }

  const [before, after] = await Promise.all([
    messagesQuery(conversationId).lt('created_at', target.created_at).order('created_at', { ascending: false }).limit(CONTEXT_SIZE),
    messagesQuery(conversationId).gt('created_at', target.created_at).order('created_at', { ascending: true }).limit(CONTEXT_SIZE),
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

/**
 * Mensagens a partir de uma data (inclusive), para recuperar o que chegou enquanto
 * a conexão em tempo real estava caída. Repetições são removidas por mergeMessages.
 */
export async function getMessagesSince(conversationId: string, sinceIso: string | null): Promise<Message[]> {
  let query = messagesQuery(conversationId);
  if (sinceIso) query = query.gte('created_at', sinceIso);
  const { data, error } = await query.order('created_at', { ascending: true }).limit(CATCH_UP_LIMIT);
  if (error) throw error;
  return ((data ?? []) as unknown as MessageRow[]).map(toMessage);
}

/** Busca uma mensagem completa (com nome de quem enviou). Null se não estiver acessível. */
export async function getMessageById(messageId: string): Promise<Message | null> {
  const { data, error } = await getSupabase().from('messages').select(MESSAGE_COLUMNS).eq('id', messageId).maybeSingle();
  if (error) throw error;
  return data ? toMessage(data as unknown as MessageRow) : null;
}

export async function sendMessage(conversationId: string, body: string): Promise<Message> {
  const text = body.trim();
  if (!text) throw new Error('Escreva uma mensagem antes de enviar.');
  if (text.length > MESSAGE_MAX_LENGTH) throw new Error(`A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`);

  const { data, error } = await getSupabase()
    .from('messages')
    .insert({ conversation_id: conversationId, body: text })
    .select(MESSAGE_COLUMNS)
    .single();
  if (error) throw error;
  return toMessage(data as unknown as MessageRow);
}

type ConversationSummaryRow = {
  conversation_id: string;
  title: string;
  conversation_type: ConversationType;
  last_activity_at: string;
  last_message_body: string | null;
  last_sender_id: string | null;
  last_sender_name: string | null;
  // Campos novos: podem faltar enquanto o script 20261107150000 não for aplicado
  unread_count?: number | null;
  avatar_path?: string | null;
  member_names?: string | null;
};

/** Conversas de que o usuário participa, da mais recente para a mais antiga. */
export async function listMyConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await getSupabase().rpc('list_my_conversations');
  if (error) throw error;
  return ((data ?? []) as ConversationSummaryRow[]).map((row) => ({
    conversationId: row.conversation_id,
    title: row.title,
    conversationType: row.conversation_type,
    lastActivityAt: row.last_activity_at,
    lastMessageBody: row.last_message_body,
    lastSenderId: row.last_sender_id,
    lastSenderName: row.last_sender_name,
    unreadCount: Math.max(0, Number(row.unread_count ?? 0) || 0),
    avatarPath: row.avatar_path ?? null,
    memberNames: row.member_names ?? '',
  }));
}

/** Marca a conversa como lida pelo usuário logado (o servidor confere se ele participa). */
export async function markConversationRead(conversationId: string): Promise<void> {
  const { error } = await getSupabase().rpc('mark_conversation_read', { p_conversation_id: conversationId });
  if (error) throw error;
}
