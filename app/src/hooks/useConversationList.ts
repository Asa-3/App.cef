import { useCallback, useEffect, useRef, useState } from 'react';
import { listMyConversations } from '@/services/conversationService';
import type { MessageInsertEvent } from '@/services/realtimeService';
import type { ConversationSummary } from '@/types';
import { useAuth } from './useAuth';
import { useRealtimeMessages } from './useRealtimeMessages';

/** Lista de conversas que se atualiza sozinha quando chega mensagem nova. */
export function useConversationList() {
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | undefined>();
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
      if (!silent) setError(err instanceof Error ? err : new Error(String(err)));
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
    refreshTimer.current = setTimeout(() => {
      void load(true);
    }, 250);
  }, [load]);

  const handleMessage = useCallback(
    (event: MessageInsertEvent) => {
      // A mensagem enviada pelo próprio usuário já foi refletida na interface.
      if (event.sender_id === myIdRef.current) return;
      scheduleRefresh();
    },
    [scheduleRefresh],
  );

  const connectionStatus = useRealtimeMessages({
    enabled: Boolean(user),
    onInsert: handleMessage,
    onResync: scheduleRefresh,
  });

  const refresh = useCallback(() => {
    void load(false);
  }, [load]);

  return { items, isLoading, error, refresh, connectionStatus };
}
