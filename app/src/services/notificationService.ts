import { getSupabase } from '@/lib/supabase';

export type PersistentNotification = {
  id: string;
  recipientId: string;
  actorId: string | null;
  conversationId: string;
  messageId: string;
  eventType: 'new_message';
  createdAt: string;
  readAt: string | null;
};

type NotificationRow = {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  conversation_id: string;
  message_id: string;
  event_type: 'new_message';
  created_at: string;
  read_at: string | null;
};

function fromRow(row: NotificationRow): PersistentNotification {
  return {
    id: row.id,
    recipientId: row.recipient_id,
    actorId: row.actor_id,
    conversationId: row.conversation_id,
    messageId: row.message_id,
    eventType: row.event_type,
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

export type ListNotificationsOptions = {
  /** Page size is bounded to avoid unbounded reads on mobile. */
  pageSize?: number;
  /** Zero-based page index. */
  page?: number;
  unreadOnly?: boolean;
};

/**
 * Paginated notification inbox for the signed-in user.
 * RLS is the authorization boundary; this service never accepts a recipient ID.
 */
export async function listMyNotifications(options: ListNotificationsOptions = {}): Promise<PersistentNotification[]> {
  const pageSize = Math.max(1, Math.min(Math.trunc(options.pageSize ?? 20), 50));
  const page = Math.max(0, Math.trunc(options.page ?? 0));
  let query = getSupabase()
    .from('notifications')
    .select('id, recipient_id, actor_id, conversation_id, message_id, event_type, created_at, read_at')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });

  if (options.unreadOnly) query = query.is('read_at', null);
  const { data, error } = await query.range(page * pageSize, page * pageSize + pageSize - 1);
  if (error) throw error;
  return ((data ?? []) as NotificationRow[]).map(fromRow);
}

/** Localiza a notificação persistida que corresponde a uma mensagem recebida. */
export async function getNotificationForMessage(messageId: string): Promise<PersistentNotification | null> {
  const { data, error } = await getSupabase()
    .from('notifications')
    .select('id, recipient_id, actor_id, conversation_id, message_id, event_type, created_at, read_at')
    .eq('message_id', messageId)
    .maybeSingle<NotificationRow>();
  if (error) throw error;
  return data ? fromRow(data) : null;
}

/**
 * Marca somente a notificação do usuário autenticado como vista.
 * Não modifica conversation_reads nem cria recibo de leitura da mensagem.
 */
export async function markNotificationRead(notificationId: string): Promise<void> {
  const { error } = await getSupabase().rpc('mark_notification_read', {
    p_notification_id: notificationId,
  });
  if (error) throw error;
}
