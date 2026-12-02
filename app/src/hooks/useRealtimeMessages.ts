import { useEffect, useRef, useState } from 'react';
import { subscribeToNewMessages, type MessageDeletionEvent, type MessageInsertEvent } from '@/services/realtimeService';
import type { ConnectionStatus } from '@/types';

type Options = {
  /** Sem conversa = todas as conversas acessíveis. */
  conversationId?: string;
  /** Só assina quando os dados iniciais já foram carregados. */
  enabled: boolean;
  onInsert: (message: MessageInsertEvent) => void;
  onDelete?: (message: MessageDeletionEvent) => void;
  /**
   * Chamado sempre que a conexão (re)abre e quando o app volta a ficar visível:
   * é o momento de buscar na API o que pode ter chegado enquanto estava desconectado.
   */
  onResync: () => void;
};

/**
 * Assina novas mensagens em tempo real, encerra a assinatura ao sair da tela
 * e informa o estado da conexão.
 */
export function useRealtimeMessages({ conversationId, enabled, onInsert, onDelete, onResync }: Options): ConnectionStatus {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [hasConnectedOnce, setHasConnectedOnce] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  // Refs: o canal não precisa ser recriado quando as funções mudam
  const onInsertRef = useRef(onInsert);
  const onDeleteRef = useRef(onDelete ?? (() => undefined));
  const onResyncRef = useRef(onResync);
  useEffect(() => {
    onInsertRef.current = onInsert;
    onDeleteRef.current = onDelete ?? (() => undefined);
    onResyncRef.current = onResync;
  });

  useEffect(() => {
    if (!enabled) return;
    setIsSubscribed(false);
    const unsubscribe = subscribeToNewMessages({
      conversationId,
      onInsert: (message) => onInsertRef.current(message),
      onDelete: (message) => onDeleteRef.current(message),
      onStatus: (status) => {
        if (status === 'subscribed') {
          setIsSubscribed(true);
          setHasConnectedOnce(true);
          onResyncRef.current(); // cobre o intervalo entre a carga inicial e a assinatura, e as reconexões
        } else {
          setIsSubscribed(false);
        }
      },
    });
    return unsubscribe; // encerra a assinatura ao sair da conversa/tela
  }, [conversationId, enabled]);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    // No celular o navegador pausa a aba em segundo plano: ao voltar, recupera o que faltou
    const onVisible = () => {
      if (document.visibilityState === 'visible') onResyncRef.current();
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!isOnline) return 'offline';
  if (isSubscribed) return 'connected';
  return hasConnectedOnce ? 'reconnecting' : 'connecting';
}
