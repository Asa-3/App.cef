import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getConversation,
  getMessageById,
  getMessagesAround,
  getMessagesSince,
  markConversationRead,
  mergeMessages,
  messageFromRow,
  sendAttachment,
  sendMessage,
  type AttachmentInput,
} from '@/services/conversationService';
import type { MessageInsertEvent } from '@/services/realtimeService';
import type { Conversation, Message } from '@/types';
import { useRealtimeMessages } from './useRealtimeMessages';

/**
 * Mensagens de uma conversa: carga inicial, tempo real, envio,
 * remoção de duplicadas e recuperação após reconexão.
 */
export function useConversationMessages(
  conversationId: string,
  targetMessageId?: string,
) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [targetFound, setTargetFound] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [reloadVersion, setReloadVersion] = useState(0);
  const messagesRef = useRef<Message[]>([]);

  const merge = useCallback((incoming: Message[]) => {
    setMessages((current) => {
      const next = mergeMessages(current, incoming);
      messagesRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(undefined);

    Promise.all([
      getConversation(conversationId),
      getMessagesAround(conversationId, targetMessageId),
    ])
      .then(([nextConversation, result]) => {
        if (!active) return;
        setConversation(nextConversation);
        setTargetFound(result.targetFound);
        messagesRef.current = result.messages;
        setMessages(result.messages);
      })
      .catch((loadError) => {
        if (active) setError(loadError);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId, targetMessageId, reloadVersion]);

  const handleInsert = useCallback(
    (event: MessageInsertEvent) => {
      if (messagesRef.current.some((message) => message.id === event.id)) {
        return;
      }

      const existingSenderMessage = messagesRef.current.find(
        (message) => message.senderId === event.sender_id,
      );

      if (existingSenderMessage) {
        merge([
          messageFromRow(
            event as Parameters<typeof messageFromRow>[0],
            existingSenderMessage.senderName,
          ),
        ]);
        return;
      }

      void getMessageById(event.id)
        .then((message) => {
          if (message) merge([message]);
        })
        .catch(() => undefined);
    },
    [merge],
  );

  const catchUp = useCallback(() => {
    void getMessagesSince(
      conversationId,
      messagesRef.current.at(-1)?.createdAt ?? null,
    )
      .then(merge)
      .catch(() => undefined);
  }, [conversationId, merge]);

  const readTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isReady = !isLoading && !error && conversation !== null;

  const scheduleMarkRead = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    clearTimeout(readTimer.current);
    readTimer.current = setTimeout(() => {
      readTimer.current = undefined;
      void markConversationRead(conversationId).catch(() => undefined);
    }, 800);
  }, [conversationId]);

  useEffect(() => {
    if (!isReady) return;
    scheduleMarkRead();
    const handleVisibility = () => scheduleMarkRead();

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (readTimer.current !== undefined) {
        clearTimeout(readTimer.current);
        readTimer.current = undefined;
        void markConversationRead(conversationId).catch(() => undefined);
      }
    };
  }, [isReady, scheduleMarkRead, conversationId]);

  const connectionStatus = useRealtimeMessages({
    conversationId,
    enabled: isReady,
    onInsert: (event) => {
      handleInsert(event);
      scheduleMarkRead();
    },
    onResync: () => {
      catchUp();
      scheduleMarkRead();
    },
  });

  const send = useCallback(
    async (text: string) => {
      const message = await sendMessage(conversationId, text);
      merge([message]);
      return message;
    },
    [conversationId, merge],
  );

  const sendMedia = useCallback(
    async (userId: string, attachment: AttachmentInput) => {
      const message = await sendAttachment(
        conversationId,
        userId,
        attachment,
      );
      merge([message]);
      return message;
    },
    [conversationId, merge],
  );

  return {
    conversation,
    messages,
    targetFound,
    isLoading,
    error,
    reload: () => setReloadVersion((version) => version + 1),
    send,
    sendMedia,
    connectionStatus,
  };
}
