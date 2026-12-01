import { getSupabase } from '@/lib/supabase';
import type {
  Conversation,
  ConversationSummary,
  Message,
  MessageKind,
} from '@/types';

const MESSAGE_BASE_COLUMNS =
  'id, conversation_id, sender_id, body, created_at, sender:profiles(full_name)';
const MESSAGE_MEDIA_COLUMNS =
  'kind, attachment_path, attachment_mime, attachment_size, audio_duration_ms, image_width, image_height';
const MESSAGE_NAME_COLUMNS = 'attachment_name';

let messageSchemaLevel = 2;

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  deleted_at?: string | null;
  sender?: { full_name?: string | null } | null;
  kind?: string | null;
  attachment_path?: string | null;
  attachment_mime?: string | null;
  attachment_size?: number | null;
  audio_duration_ms?: number | null;
  image_width?: number | null;
  image_height?: number | null;
  attachment_name?: string | null;
};

type MessageQueryResult = {
  data: MessageRow | MessageRow[] | null;
  error: { code?: string; message?: string } | null;
};

function messageColumns(): string {
  return [
    MESSAGE_BASE_COLUMNS,
    ...(messageSchemaLevel >= 1 ? [MESSAGE_MEDIA_COLUMNS] : []),
    ...(messageSchemaLevel >= 2 ? [MESSAGE_NAME_COLUMNS] : []),
  ].join(', ');
}

function isMissingMessageColumn(error: MessageQueryResult['error']): boolean {
  return error?.code === '42703' || error?.code === 'PGRST204';
}

async function withCompatibleMessageColumns(
  query: (columns: string) => Promise<MessageQueryResult>,
): Promise<MessageQueryResult> {
  let result = await query(messageColumns());
  while (messageSchemaLevel > 0 && isMissingMessageColumn(result.error)) {
    messageSchemaLevel -= 1;
    result = await query(messageColumns());
  }
  return result;
}

function mapMessage(row: MessageRow): Message {
  const kind: MessageKind =
    row.kind === 'image' || row.kind === 'audio' || row.kind === 'file'
      ? row.kind
      : 'text';

  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: row.sender?.full_name ?? 'Colaborador',
    body: row.body,
    createdAt: row.created_at,
    kind,
    attachment:
      kind !== 'text' && row.attachment_path
        ? {
            path: row.attachment_path,
            mime: row.attachment_mime ?? null,
            size: row.attachment_size ?? null,
            durationMs: row.audio_duration_ms ?? null,
            width: row.image_width ?? null,
            height: row.image_height ?? null,
            name: row.attachment_name ?? null,
          }
        : null,
  };
}

export async function getMessageById(messageId: string): Promise<Message | null> {
  const { data, error } = await withCompatibleMessageColumns((columns) =>
    getSupabase()
      .from('messages')
      .select(columns)
      .eq('id', messageId)
      .maybeSingle() as unknown as Promise<MessageQueryResult>,
  );
  if (error) throw error;
  return data && !Array.isArray(data) ? mapMessage(data) : null;
}

type ConversationListRow = {
  conversation_id: string;
  title: string;
  conversation_type: Conversation['type'];
  last_activity_at: string;
  last_message_body: string | null;
  last_sender_id: string | null;
  last_sender_name: string | null;
  unread_count: number | string | null;
  avatar_path: string | null;
  member_names: string | null;
};

/** Lista as conversas do usuário usando a RPC que aplica as regras de acesso do banco. */
export async function listMyConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await getSupabase().rpc('list_my_conversations');
  if (error) throw error;

  return ((data ?? []) as ConversationListRow[]).map((row) => ({
    conversationId: row.conversation_id,
    title: row.title,
    conversationType: row.conversation_type,
    lastActivityAt: row.last_activity_at,
    lastMessageBody: row.last_message_body,
    lastSenderId: row.last_sender_id,
    lastSenderName: row.last_sender_name,
    unreadCount: Math.max(0, Number(row.unread_count ?? 0) || 0),
    avatarPath: row.avatar_path ?? null,
    memberNames: row.member_names ?? '',
  }));
}

export async function markConversationRead(
  conversationId: string,
): Promise<void> {
  const { error } = await getSupabase().rpc('mark_conversation_read', {
    p_conversation_id: conversationId,
  });
  if (error) throw error;
}

/** Informações mínimas para exibir o cabeçalho de uma conversa. */
export async function getConversation(
  conversationId: string,
): Promise<Conversation | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('conversations')
    .select('id, type')
    .eq('id', conversationId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { data: title, error: titleError } = await supabase.rpc(
    'conversation_display_title',
    { p_conversation_id: conversationId },
  );
  if (titleError) throw titleError;

  return {
    id: data.id,
    type: data.type as Conversation['type'],
    title: title ?? 'Conversa',
  };
}
