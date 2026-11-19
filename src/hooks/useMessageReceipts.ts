import { useCallback, useEffect, useRef, useState } from 'react';
import { getConversationReceipts, getDeliveryStatus, subscribeToReceipts } from '@/services/receiptService';
import type { DeliveryStatus, MemberReceipt, Message } from '@/types';

/**
 * Listras das minhas mensagens numa conversa (enviada, entregue, lida),
 * atualizadas em tempo real. Se o servidor ainda não tem o recurso, fica tudo em "enviada".
 */
export function useMessageReceipts(conversationId: string, enabled: boolean) {
  const [receipts, setReceipts] = useState<MemberReceipt[] | null>(null);
  const loadTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(() => {
    clearTimeout(loadTimer.current);
    loadTimer.current = setTimeout(() => {
      getConversationReceipts(conversationId)
        .then(setReceipts)
        .catch(() => undefined); // sem o script do banco: continua com 1 listra
    }, 300);
  }, [conversationId]);

  useEffect(() => {
    setReceipts(null);
  }, [conversationId]);

  useEffect(() => {
    if (!enabled) return;
    load();
    const unsubscribe = subscribeToReceipts(
      conversationId,
      (change) =>
        setReceipts((current) => {
          if (!current) return current;
          const index = current.findIndex((receipt) => receipt.userId === change.userId);
          if (index < 0) {
            load(); // participante novo: busca a lista completa
            return current;
          }
          const next = [...current];
          next[index] = { ...next[index], deliveredAt: change.deliveredAt, readAt: change.readAt };
          return next;
        }),
      load, // (re)conectou: pode ter perdido mudanças
    );
    // Ao voltar para o app, confere de novo
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribe();
      clearTimeout(loadTimer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [conversationId, enabled, load]);

  const statusOf = useCallback((message: Message): DeliveryStatus => getDeliveryStatus(message, receipts), [receipts]);

  return { statusOf, reloadReceipts: load };
}
