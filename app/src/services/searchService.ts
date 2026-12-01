import { getSupabase } from '@/lib/supabase';
import type { ConversationType, SearchResults } from '@/types';

export const SEARCH_MIN_LENGTH = 2;

type MessageRow = {
  message_id: string;
  conversation_id: string;
  conversation_title: string;
  conversation_type: ConversationType;
  sender_id: string;
  sender_name: string;
  created_at: string;
  snippet: string;
};

type ConversationRow = {
  conversation_id: string;
  title: string;
  conversation_type: ConversationType;
  last_message_at: string | null;
};

/**
 * Busca conversas e mensagens no Supabase.
 * As funções rodam com as permissões do usuário logado (RLS),
 * então só voltam conversas de que ele participa.
 */
export async function search(query: string): Promise<SearchResults> {
  const term = query.trim();
  if (term.length < SEARCH_MIN_LENGTH) {
    return { conversations: [], messages: [] };
  }

  const supabase = getSupabase();
  const [conversations, messages] = await Promise.all([
    supabase.rpc('search_conversations', {
      p_query: term,
      p_limit: 20,
    }),
    supabase.rpc('search_messages', {
      p_query: term,
      p_limit: 40,
    }),
  ]);

  if (conversations.error) throw conversations.error;
  if (messages.error) throw messages.error;

  return {
    conversations: ((conversations.data ?? []) as ConversationRow[]).map(
      (row) => ({
        conversationId: row.conversation_id,
        title: row.title,
        conversationType: row.conversation_type,
        lastMessageAt: row.last_message_at,
      }),
    ),
    messages: ((messages.data ?? []) as MessageRow[]).map((row) => ({
      messageId: row.message_id,
      conversationId: row.conversation_id,
      conversationTitle: row.conversation_title,
      conversationType: row.conversation_type,
      senderId: row.sender_id,
      senderName: row.sender_name,
      createdAt: row.created_at,
      snippet: row.snippet,
    })),
  };
}

/** Mensagem amigável para erros de consulta e recursos ainda não migrados. */
export function getDataErrorMessage(error: unknown): string {
  const value = error as { code?: string; message?: string };
  if (!navigator.onLine || value?.message === 'Failed to fetch') {
    return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
  }
  if (value?.code === 'PGRST202') {
    return 'Este recurso ainda não foi ativado no servidor. Avise a equipe de TI.';
  }
  if (value?.code === '42501') {
    return 'Você não tem permissão para consultar estes dados.';
  }
  return 'Não foi possível carregar os dados. Tente novamente.';
}
