import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getConversation,
  getMessageById,
  getMessagesAround,
  getMessagesSince,
  mergeMessages,
  sendMessage,
} from '@/services/conversationService';
import type { MessageInsertEvent } from '@/services/realtimeService';
import type { Conversation, Message } from '@/types';
import { useRealtimeMessages } from './useRealtimeMessages';

/**
 * Mensagens de uma conversa: carga inicial, tempo real, envio,
 * remoção de duplicadas e recuperação após reconexão.
 */
export function useConversationMessages(conversationId: string, targetMessageId?: string) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [targetFound, setTargetFound] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  const messagesRef = useRef<Message[]>([]);

  const applyMessages = useCallback((incoming: Message[]) => {
    setMessages((current) => {
      const next = mergeMessages(current, incoming);
      messagesRef.current = next;
      return next;
    });
  }, []);

  // Carga inicial (ou nova tentativa)
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(undefined);
    Promise.all([getConversation(conversationId), getMessagesAround(conversationId, targetMessageId)])
      .then(([loadedConversation, loaded]) => {
        if (!active) return;
        setConversation(loadedConversation);
        setTargetFound(loaded.targetFound);
        messagesRef.current = loaded.messages;
        setMessages(loaded.messages);
      })
      .catch((err: unknown) => active && setError(err))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [conversationId, targetMessageId, attempt]);

  const handleInsert = useCallback(
    (row: MessageInsertEvent) => {
      if (messagesRef.current.some((message) => message.id === row.id)) return; // já veio pela API
      const knownSender = messagesRef.current.find((message) => message.senderId === row.sender_id);
      if (knownSender) {
        applyMessages([
          {
            id: row.id,
            conversationId: row.conversation_id,
            senderId: row.sender_id,
            senderName: knownSender.senderName,
            body: row.body,
            createdAt: row.created_at,
          },
        ]);
        return;
      }
      // Remetente ainda desconhecido nesta tela: busca a mensagem completa
      getMessageById(row.id)
        .then((message) => message && applyMessages([message]))
        .catch(() => undefined);
    },
    [applyMessages],
  );

  const handleResync = useCallback(() => {
    const last = messagesRef.current.at(-1);
    getMessagesSince(conversationId, last?.createdAt ?? null)
      .then(applyMessages)
      .catch(() => undefined); // o aviso de conexão já informa o usuário
  }, [conversationId, applyMessages]);

  const connectionStatus = useRealtimeMessages({
    conversationId,
    enabled: !isLoading && !error && conversation !== null,
    onInsert: handleInsert,
    onResync: handleResync,
  });

  const send = useCallback(
    async (body: string) => {
      const message = await sendMessage(conversationId, body);
      applyMessages([message]); // o evento em tempo real da mesma mensagem será ignorado
      return message;
    },
    [conversationId, applyMessages],
  );

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { conversation, messages, targetFound, isLoading, error, reload, send, connectionStatus };
}
