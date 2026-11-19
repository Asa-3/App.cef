import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { env } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimeMessages } from '@/hooks/useRealtimeMessages';
import { getMessageById, listMyConversations } from '@/services/conversationService';
import { getPushStatus, registerServiceWorker, setAppBadge } from '@/services/pushService';
import { markMessagesDelivered, subscribeToMyMemberships } from '@/services/receiptService';
import type { MessageInsertEvent } from '@/services/realtimeService';
import type { ConversationSummary } from '@/types';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './Notifications.module.css';

type NotificationsContextValue = {
  /** Total de mensagens não lidas (todas as conversas). */
  totalUnread: number;
  /** Recalcula o total (ex.: depois de ler uma conversa). */
  refresh: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue>({ totalUnread: 0, refresh: () => undefined });

export function useNotifications(): NotificationsContextValue {
  return useContext(NotificationsContext);
}

type Toast = {
  id: string;
  conversationId: string;
  title: string;
  text: string;
  photoPath: string | null;
  isGroup: boolean;
};

const TOAST_MS = 5000;

/**
 * Avisos de mensagens novas e atividades em todo o app (enquanto ele está aberto):
 * contador de não lidas, aviso no topo da tela, número na aba do navegador
 * e no ícone do app, notificação do sistema quando o app está em segundo plano,
 * aviso de "você foi adicionado a um grupo" e confirmação de entrega (2 listras para quem enviou).
 */
export function NotificationsLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [totalUnread, setTotalUnread] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const conversationsRef = useRef(new Map<string, ConversationSummary>());
  const pathnameRef = useRef(pathname);
  const pushOnRef = useRef(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const deliveredTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Confirma ao servidor que as mensagens chegaram aqui (vários eventos seguidos = 1 chamada). */
  const scheduleDelivered = useCallback(() => {
    clearTimeout(deliveredTimer.current);
    deliveredTimer.current = setTimeout(() => {
      markMessagesDelivered().catch(() => undefined); // sem o script do banco: só não muda as listras
    }, 1000);
  }, []);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const load = useCallback(async () => {
    try {
      const list = await listMyConversations();
      conversationsRef.current = new Map(list.map((item) => [item.conversationId, item]));
      setTotalUnread(list.reduce((sum, item) => sum + item.unreadCount, 0));
    } catch {
      // Sem conexão: mantém o último número conhecido
    }
  }, []);

  const refresh = useCallback(() => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => void load(), 600);
  }, [load]);

  // Carga inicial, registro do service worker e estado do push neste aparelho
  useEffect(() => {
    void load();
    scheduleDelivered();
    void registerServiceWorker();
    getPushStatus()
      .then((status) => (pushOnRef.current = status === 'on'))
      .catch(() => undefined);
    return () => {
      clearTimeout(refreshTimer.current);
      clearTimeout(toastTimer.current);
      clearTimeout(deliveredTimer.current);
    };
  }, [load, scheduleDelivered]);

  // Ao trocar de tela (ex.: saiu de uma conversa que acabou de ler), recalcula
  useEffect(() => {
    refresh();
  }, [pathname, refresh]);

  // Número na aba do navegador e no ícone do app instalado
  useEffect(() => {
    document.title = totalUnread > 0 ? `(${totalUnread > 99 ? '99+' : totalUnread}) ${env.appName}` : env.appName;
    setAppBadge(totalUnread);
  }, [totalUnread]);

  const showToast = useCallback((next: Toast) => {
    setToast(next);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
    navigator.vibrate?.(80);
  }, []);

  /**
   * Mostra o aviso: no topo da tela com o app aberto, ou notificação do sistema
   * com o app em segundo plano (se o push não for avisar sozinho).
   */
  const notify = useCallback(
    async (next: Toast, options: { skipOnMessagesList: boolean }) => {
      if (document.visibilityState !== 'visible') {
        if (!pushOnRef.current && 'Notification' in window && Notification.permission === 'granted') {
          const registration = await navigator.serviceWorker?.getRegistration('/').catch(() => undefined);
          registration
            ?.showNotification(next.title, {
              body: next.text.slice(0, 200),
              tag: `conversa-${next.conversationId}`,
              icon: '/icon.svg',
              data: { url: conversationPath(next.conversationId) },
            })
            .catch(() => undefined);
        }
        return;
      }
      // Na lista de conversas a própria lista já mostra a mensagem
      if (options.skipOnMessagesList && pathnameRef.current === ROUTES.messages) return;
      showToast(next);
    },
    [showToast],
  );

  const handleInsert = useCallback(
    async (row: MessageInsertEvent) => {
      refresh();
      if (!user || row.sender_id === user.id) return; // mensagem minha: não avisa
      scheduleDelivered(); // chegou neste aparelho: quem enviou passa a ver 2 listras

      const isOpenHere = pathnameRef.current === conversationPath(row.conversation_id);
      const isVisible = document.visibilityState === 'visible';
      if (isOpenHere && isVisible) return; // já está lendo esta conversa

      setTotalUnread((n) => n + 1);

      // Monta o texto: nome da conversa e quem enviou
      let conversation = conversationsRef.current.get(row.conversation_id);
      if (!conversation) {
        await load();
        conversation = conversationsRef.current.get(row.conversation_id);
      }
      const isGroup = conversation?.conversationType === 'group';
      let senderName = '';
      if (isGroup) {
        const message = await getMessageById(row.id).catch(() => null);
        senderName = message?.senderName.split(' ')[0] ?? '';
      }
      const title = conversation?.title ?? 'Nova mensagem';
      const text = isGroup && senderName ? `${senderName}: ${row.body}` : row.body;

      await notify(
        { id: row.id, conversationId: row.conversation_id, title, text, photoPath: conversation?.avatarPath ?? null, isGroup },
        { skipOnMessagesList: true },
      );
    },
    [user, refresh, load, notify, scheduleDelivered],
  );

  useRealtimeMessages({
    enabled: Boolean(user),
    onInsert: (row) => void handleInsert(row),
    onResync: () => {
      refresh();
      scheduleDelivered(); // voltou a conexão ou o app: o que chegou conta como entregue
    },
  });

  // Atividade relevante: alguém me adicionou a um grupo
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    return subscribeToMyMemberships(userId, ({ conversationId }) => {
      void (async () => {
        await load(); // o grupo novo entra na lista e no contador
        const conversation = conversationsRef.current.get(conversationId);
        if (!conversation || conversation.conversationType !== 'group') return;
        await notify(
          {
            id: `grupo-${conversationId}-${Date.now()}`,
            conversationId,
            title: conversation.title,
            text: 'Você foi adicionado(a) a este grupo',
            photoPath: conversation.avatarPath,
            isGroup: true,
          },
          { skipOnMessagesList: false },
        );
      })();
    });
  }, [userId, load, notify]);

  const value = useMemo(() => ({ totalUnread, refresh }), [totalUnread, refresh]);

  return (
    <NotificationsContext.Provider value={value}>
      <Outlet />
      {toast && (
        <div className={styles.toastArea} role="status" aria-live="polite">
          <button
            type="button"
            className={styles.toast}
            onClick={() => {
              setToast(null);
              navigate(conversationPath(toast.conversationId));
            }}
          >
            <Avatar
              name={toast.title}
              size={40}
              photoPath={toast.photoPath}
              photoBucket={toast.isGroup ? 'group-avatars' : 'avatars'}
            />
            <span className={styles.toastBody}>
              <span className={styles.toastTitle}>{toast.title}</span>
              <span className={styles.toastText}>{toast.text}</span>
            </span>
          </button>
          <button type="button" className={styles.toastClose} onClick={() => setToast(null)} aria-label="Fechar aviso">
            ✕
          </button>
        </div>
      )}
    </NotificationsContext.Provider>
  );
}
