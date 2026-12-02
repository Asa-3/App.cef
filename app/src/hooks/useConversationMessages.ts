import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getConversation,
  getMessageById,
  getMessagesAround,
  getMessagesSince,
  getVisibleMessageIds,
  deleteMessage,
  retryPendingMessageStorageCleanup,
  markConversationRead,
  mergeMessages,
  messageFromRow,
  sendAttachment,
  sendMessage,
  type AttachmentInput,
} from '@/services/conversationService';
import type { MessageDeletionEvent, MessageInsertEvent } from '@/services/realtimeService';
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
        // A fila é durável no banco; a próxima abertura da conversa retoma jobs com backoff.
        void retryPendingMessageStorageCleanup().catch(() => undefined);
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
        applyMessages([messageFromRow(row, knownSender.senderName)]);
        return;
      }
      // Remetente ainda desconhecido nesta tela: busca a mensagem completa
      getMessageById(row.id)
        .then((message) => message && applyMessages([message]))
        .catch(() => undefined);
    },
    [applyMessages],
  );

  const handleDeleteEvent = useCallback((row: MessageDeletionEvent) => {
    setMessages((current) => {
      const next = current.filter((message) => message.id !== row.id);
      messagesRef.current = next;
      return next;
    });
  }, []);

  const removeMessage = useCallback(async (messageId: string) => {
    const result = await deleteMessage(messageId);
    // A RPC confirma a exclusão lógica; mesmo se a limpeza do Storage falhar,
    // não mantemos a mensagem visível como se ainda estivesse ativa.
    handleDeleteEvent({ id: messageId, conversation_id: conversationId, deleted_at: new Date().toISOString() });
    return result;
  }, [conversationId, handleDeleteEvent]);

  const handleResync = useCallback(() => {
    const current = messagesRef.current;
    const last = current.at(-1);
    Promise.all([
      getMessagesSince(conversationId, last?.createdAt ?? null),
      getVisibleMessageIds(conversationId, current.map((message) => message.id)),
    ])
      .then(([incoming, visibleIds]) => {
        const visible = new Set(visibleIds);
        setMessages((existing) => {
          const retained = existing.filter((message) => visible.has(message.id));
          const next = mergeMessages(retained, incoming);
          messagesRef.current = next;
          return next;
        });
      })
      .catch(() => undefined); // o aviso de conexão já informa o usuário
  }, [conversationId]);

  // Marcar como lida: ao abrir, ao chegar mensagem com a tela visível e ao voltar para o app.
  // Vários eventos seguidos viram uma única chamada. Falha aqui não atrapalha a conversa
  // (ex.: script do banco ainda não aplicado); a lista só continua mostrando como não lida.
  const readTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isReady = !isLoading && !error && conversation !== null;
  const scheduleMarkRead = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    clearTimeout(readTimer.current);
    readTimer.current = setTimeout(() => {
      readTimer.current = undefined;
      markConversationRead(conversationId).catch(() => undefined);
    }, 800);
  }, [conversationId]);

  useEffect(() => {
    if (!isReady) return;
    scheduleMarkRead();
    const onVisible = () => scheduleMarkRead();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      // Saiu da conversa antes do intervalo: marca na hora para a lista já voltar sem o destaque
      if (readTimer.current !== undefined) {
        clearTimeout(readTimer.current);
        readTimer.current = undefined;
        markConversationRead(conversationId).catch(() => undefined);
      }
    };
  }, [isReady, scheduleMarkRead, conversationId]);

  const handleInsertAndRead = useCallback(
    (row: MessageInsertEvent) => {
      handleInsert(row);
      scheduleMarkRead();
    },
    [handleInsert, scheduleMarkRead],
  );

  // Ao reconectar, as mensagens que faltavam aparecem na tela: também contam como lidas
  const handleResyncAndRead = useCallback(() => {
    handleResync();
    scheduleMarkRead();
  }, [handleResync, scheduleMarkRead]);

  const connectionStatus = useRealtimeMessages({
    conversationId,
    enabled: isReady,
    onInsert: handleInsertAndRead,
    onDelete: handleDeleteEvent,
    onResync: handleResyncAndRead,
  });

  const send = useCallback(
    async (body: string) => {
      const message = await sendMessage(conversationId, body);
      applyMessages([message]); // o evento em tempo real da mesma mensagem será ignorado
      return message;
    },
    [conversationId, applyMessages],
  );

  /** Envia foto ou áudio (o arquivo sobe primeiro, depois a mensagem aparece na tela). */
  const sendMedia = useCallback(
    async (senderId: string, input: AttachmentInput) => {
      const message = await sendAttachment(conversationId, senderId, input);
      applyMessages([message]);
      return message;
    },
    [conversationId, applyMessages],
  );

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { conversation, messages, targetFound, isLoading, error, reload, send, sendMedia, removeMessage, connectionStatus };
}
