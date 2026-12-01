import { useEffect, useRef, useState } from 'react';
import {
  subscribeToMessages,
  type MessageInsertEvent,
} from '@/services/realtimeService';
import type { ConnectionStatus } from '@/types';

type UseRealtimeMessagesOptions = {
  conversationId?: string;
  enabled: boolean;
  onInsert: (message: MessageInsertEvent) => void;
  onResync: () => void;
};

/** Mantém uma inscrição realtime e sinaliza conexão, reconexão e retorno à aba. */
export function useRealtimeMessages({
  conversationId,
  enabled,
  onInsert,
  onResync,
}: UseRealtimeMessagesOptions): ConnectionStatus {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [hasConnectedOnce, setHasConnectedOnce] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const onInsertRef = useRef(onInsert);
  const onResyncRef = useRef(onResync);

  useEffect(() => {
    onInsertRef.current = onInsert;
    onResyncRef.current = onResync;
  });

  useEffect(() => {
    if (!enabled) {
      setIsSubscribed(false);
      return;
    }

    setIsSubscribed(false);
    return subscribeToMessages({
      conversationId,
      onInsert: (message) => onInsertRef.current(message),
      onStatus: (status) => {
        if (status === 'subscribed') {
          setIsSubscribed(true);
          setHasConnectedOnce(true);
          onResyncRef.current();
        } else {
          setIsSubscribed(false);
        }
      },
    });
  }, [conversationId, enabled]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        onResyncRef.current();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  if (!isOnline) return 'offline';
  if (isSubscribed) return 'connected';
  return hasConnectedOnce ? 'reconnecting' : 'connecting';
}
