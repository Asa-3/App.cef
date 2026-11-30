import { useCallback, useEffect, useRef, useState } from 'react';
import { listMyConversations } from '@/services/conversationService';
import type { MessageInsertEvent } from '@/services/realtimeService';
import type { ConversationSummary } from '@/types';
import { useAuth } from './useAuth';
import { useContactNames } from './useContactNames';
import { useRealtimeMessages } from './useRealtimeMessages';

/** Lista de conversas que se atualiza sozinha quando chega mensagem nova. */
export function useConversationList() {
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { user } = useAuth();
  const myIdRef = useRef(user?.id);
  useEffect(() => {
    myIdRef.current = user?.id;
  }, [user?.id]);

  const load = useCallback(async (silent: boolean) => {
    if (!silent) {
      setIsLoading(true);
      setError(undefined);
    }
    try {
      setItems(await listMyConversations());
      setError(undefined);
    } catch (err) {
      if (!silent) setError(err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
    return () => clearTimeout(refreshTimer.current);
  }, [load]);

  /** Junta vários eventos seguidos numa única atualização. */
  const scheduleRefresh = useCallback(() => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => void load(true), 400);
  }, [load]);

  const handleInsert = useCallback(
    (row: MessageInsertEvent) => {
      // Atualiza na hora (sobe a conversa e mostra a prévia) e confirma com a API em seguida
      setItems((current) => {
        const index = current.findIndex((item) => item.conversationId === row.conversation_id);
        if (index < 0) return current; // conversa nova: aparece no refresh
        const isFromOther = row.sender_id !== myIdRef.current;
        const updated: ConversationSummary = {
          ...current[index],
          // Mensagem de outra pessoa conta como não lida; a minha zera (eu respondi, então li)
          unreadCount: isFromOther ? Math.min(current[index].unreadCount + 1, 100) : 0,
          lastActivityAt: row.created_at,
          lastMessageBody: row.body,
          lastSenderId: row.sender_id,
          lastSenderName: current[index].lastSenderId === row.sender_id ? current[index].lastSenderName : null,
        };
        return [updated, ...current.filter((_, i) => i !== index)];
      });
      scheduleRefresh();
    },
    [scheduleRefresh],
  );

  const connectionStatus = useRealtimeMessages({
    enabled: !isLoading && !error,
    onInsert: handleInsert,
    onResync: scheduleRefresh,
  });

  // Mudei o nome de um contato: o título das conversas vem do servidor, então recarrega
  const { version: namesVersion } = useContactNames();
  const firstNamesVersion = useRef(namesVersion);
  useEffect(() => {
    if (namesVersion !== firstNamesVersion.current) void load(false);
  }, [namesVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  return { items, isLoading, error, reload: () => void load(false), connectionStatus };
}
