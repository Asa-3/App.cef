import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { env } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useContactNames } from '@/hooks/useContactNames';
import { useRealtimeMessages } from '@/hooks/useRealtimeMessages';
import { getMessageById, listMyConversations } from '@/services/conversationService';
import { getPushStatus, registerServiceWorker, setAppBadge } from '@/services/pushService';
import { getNotificationForMessage, listMyNotifications, markNotificationRead } from '@/services/notificationService';
import { subscribeToMyMemberships } from '@/services/receiptService';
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
  notificationId: string | null;
};

const TOAST_MS = 5000;

/**
 * Avisos de mensagens novas e atividades em todo o app (enquanto ele está aberto):
 * contador de não lidas, aviso no topo da tela, número na aba do navegador
 * e no ícone do app, notificação do sistema quando o app está em segundo plano,
 * e aviso de "você foi adicionado a um grupo".
 */
export function NotificationsLayout() {
  const { user } = useAuth();
  // Nome que eu dei ao contato (ref: não recria os avisos quando um nome muda)
  const { nameFor } = useContactNames();
  const nameForRef = useRef(nameFor);
  nameForRef.current = nameFor;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [totalUnread, setTotalUnread] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const conversationsRef = useRef(new Map<string, ConversationSummary>());
  const pathnameRef = useRef(pathname);
  const pushOnRef = useRef(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastRef = useRef<Toast | null>(null);
  const shownNotificationIds = useRef(new Set<string>());
  const restoringNotifications = useRef(false);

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
    void registerServiceWorker();
    getPushStatus()
      .then((status) => (pushOnRef.current = status === 'on'))
      .catch(() => undefined);
    return () => {
      clearTimeout(refreshTimer.current);
      clearTimeout(toastTimer.current);
    };
  }, [load]);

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
    toastRef.current = next;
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
              icon: '/icon-192.png',
              badge: '/badge-96.png',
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
        senderName = message ? nameForRef.current(row.sender_id, message.senderName).split(' ')[0] : '';
      }
      const title = conversation?.title ?? 'Nova mensagem';
      const text = isGroup && senderName ? `${senderName}: ${row.body}` : row.body;

      const notification = await getNotificationForMessage(row.id).catch(() => null);
      if (notification && isVisible) shownNotificationIds.current.add(notification.id);
      await notify(
        { id: row.id, conversationId: row.conversation_id, title, text, photoPath: conversation?.avatarPath ?? null, isGroup, notificationId: notification?.id ?? null },
        { skipOnMessagesList: true },
      );
    },
    [user, refresh, load, notify],
  );

  /** Recupera o aviso persistido mais recente sem criar uma central independente. */
  const restorePersistentNotification = useCallback(async () => {
    if (!user || document.visibilityState !== 'visible' || restoringNotifications.current || toastRef.current) return;
    restoringNotifications.current = true;
    try {
      await load();
      const pending = await listMyNotifications({ pageSize: 20, page: 0, unreadOnly: true });
      for (const notification of pending) {
        if (shownNotificationIds.current.has(notification.id)) continue;
        if (pathnameRef.current === conversationPath(notification.conversationId) && document.visibilityState === 'visible') {
          await markNotificationRead(notification.id).catch(() => undefined);
          shownNotificationIds.current.add(notification.id);
          continue;
        }
        const message = await getMessageById(notification.messageId).catch(() => null);
        if (!message) {
          // Mensagem excluída/inacessível: nunca reconstruir o conteúdo a partir do aviso.
          await markNotificationRead(notification.id).catch(() => undefined);
          shownNotificationIds.current.add(notification.id);
          continue;
        }
        const conversation = conversationsRef.current.get(notification.conversationId);
        const isGroup = conversation?.conversationType === 'group';
        const senderName = isGroup ? nameForRef.current(notification.actorId ?? message.senderId, message.senderName).split(' ')[0] : '';
        const title = conversation?.title ?? 'Nova mensagem';
        const text = isGroup && senderName ? `${senderName}: ${message.body}` : message.body;
        shownNotificationIds.current.add(notification.id);
        await notify({
          id: notification.messageId,
          conversationId: notification.conversationId,
          title,
          text,
          photoPath: conversation?.avatarPath ?? null,
          isGroup,
          notificationId: notification.id,
        }, { skipOnMessagesList: false });
        break; // Um aviso por vez; os demais permanecem persistidos até serem vistos.
      }
    } catch {
      // Offline: mantém a fila no banco e tenta novamente na próxima reconexão/retorno.
    } finally {
      restoringNotifications.current = false;
    }
  }, [user, load, notify]);

  useRealtimeMessages({
    enabled: Boolean(user),
    onInsert: (row) => void handleInsert(row),
    onResync: () => {
      refresh();
      void restorePersistentNotification();
    },
  });

  useEffect(() => {
    void restorePersistentNotification();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void restorePersistentNotification();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [restorePersistentNotification]);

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
            notificationId: null,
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
              toastRef.current = null;
              setToast(null);
              if (toast.notificationId) {
                void markNotificationRead(toast.notificationId)
                  .then(() => void restorePersistentNotification())
                  .catch(() => undefined);
              }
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
          <button type="button" className={styles.toastClose} onClick={() => { toastRef.current = null; setToast(null); }} aria-label="Fechar aviso">
            ✕
          </button>
        </div>
      )}
    </NotificationsContext.Provider>
  );
}
