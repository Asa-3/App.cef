import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { env } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimeMessages } from '@/hooks/useRealtimeMessages';
import { getMessageById, listMyConversations } from '@/services/conversationService';
import { getPushStatus, registerServiceWorker, setAppBadge } from '@/services/pushService';
import type { MessageInsertEvent } from '@/services/realtimeService';
import type { ConversationSummary } from '@/types';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './Notifications.module.css';
import { PushPrompt } from './PushSettings';

type NotificationsContextValue = {
  /** Total de mensagens não lidas (todas as conversas). */
  totalUnread: number;
  /** Recalcula o total (ex.: depois de ler uma conversa). */
  refresh: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue>({
  totalUnread: 0,
  refresh: () => undefined,
});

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
 * Avisos de mensagens novas em todo o app (enquanto ele está aberto):
 * contador de não lidas, aviso no topo da tela, número no ícone e notificação do navegador.
 */
export function NotificationsLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [totalUnread, setTotalUnread] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const conversationsRef = useRef(new Map<string, ConversationSummary>());
  const pathnameRef = useRef(pathname);
  const pushEnabledRef = useRef(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const refreshUnread = useCallback(async () => {
    try {
      const conversations = await listMyConversations();
      conversationsRef.current = new Map(
        conversations.map((conversation) => [
          conversation.conversationId,
          conversation,
        ]),
      );
      setTotalUnread(
        conversations.reduce(
          (total, conversation) => total + conversation.unreadCount,
          0,
        ),
      );
    } catch {
      // Falhas transitórias não devem desmontar a navegação.
    }
  }, []);

  const refresh = useCallback(() => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      void refreshUnread();
    }, 600);
  }, [refreshUnread]);

  useEffect(() => {
    void refreshUnread();
    void registerServiceWorker().catch(() => undefined);
    getPushStatus()
      .then((status) => {
        pushEnabledRef.current = status === 'on';
      })
      .catch(() => undefined);

    return () => {
      clearTimeout(refreshTimer.current);
      clearTimeout(toastTimer.current);
    };
  }, [refreshUnread]);

  useEffect(() => {
    refresh();
  }, [pathname, refresh]);

  useEffect(() => {
    document.title =
      totalUnread > 0
        ? `(${totalUnread > 99 ? '99+' : totalUnread}) ${env.appName}`
        : env.appName;
    void setAppBadge(totalUnread);
  }, [totalUnread]);

  const showToast = useCallback((nextToast: Toast) => {
    setToast(nextToast);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
    navigator.vibrate?.(80);
  }, []);

  const notify = useCallback(
    async (
      nextToast: Toast,
      options: { skipOnMessagesList?: boolean } = {},
    ) => {
      if (document.visibilityState === 'visible') {
        if (
          options.skipOnMessagesList &&
          pathnameRef.current === ROUTES.messages
        ) {
          return;
        }
        showToast(nextToast);
        return;
      }

      if (
        !pushEnabledRef.current &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const registration = await navigator.serviceWorker
          ?.getRegistration('/')
          .catch(() => undefined);
        await registration
          ?.showNotification(nextToast.title, {
            body: nextToast.text.slice(0, 200),
            tag: `conversa-${nextToast.conversationId}`,
            icon: '/icon.svg',
            data: { url: conversationPath(nextToast.conversationId) },
          })
          .catch(() => undefined);
      }
    },
    [showToast],
  );

  const handleMessage = useCallback(
    async (event: MessageInsertEvent) => {
      refresh();
      if (!user || event.sender_id === user.id) return;

      const isCurrentConversation =
        pathnameRef.current === conversationPath(event.conversation_id);
      const isVisible = document.visibilityState === 'visible';
      if (isCurrentConversation && isVisible) return;

      setTotalUnread((current) => current + 1);

      let conversation = conversationsRef.current.get(event.conversation_id);
      if (!conversation) {
        await refreshUnread();
        conversation = conversationsRef.current.get(event.conversation_id);
      }

      const isGroup = conversation?.conversationType === 'group';
      let senderName = '';
      if (isGroup) {
        senderName =
          (await getMessageById(event.id).catch(() => null))
            ?.senderName.split(' ')[0] ?? '';
      }

      const title = conversation?.title ?? 'Nova mensagem';
      const text =
        isGroup && senderName ? `${senderName}: ${event.body}` : event.body;

      await notify(
        {
          id: event.id,
          conversationId: event.conversation_id,
          title,
          text,
          photoPath: conversation?.avatarPath ?? null,
          isGroup,
        },
        { skipOnMessagesList: true },
      );
    },
    [user, refresh, refreshUnread, notify],
  );

  useRealtimeMessages({
    enabled: Boolean(user),
    onInsert: (event) => void handleMessage(event),
    onResync: refresh,
  });

  const value = useMemo(
    () => ({ totalUnread, refresh }),
    [totalUnread, refresh],
  );

  return (
    <NotificationsContext.Provider value={value}>
      <Outlet />
      <PushPrompt />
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
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setToast(null)}
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}
    </NotificationsContext.Provider>
  );
}
