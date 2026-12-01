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

function mapMessage(row: MessageRow, senderName?: string): Message {
  const kind: MessageKind =
    row.kind === 'image' || row.kind === 'audio' || row.kind === 'file'
      ? row.kind
      : 'text';

  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: senderName ?? row.sender?.full_name ?? 'Colaborador',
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


export function messageFromRow(row: MessageRow, senderName?: string): Message {
  return mapMessage(row, senderName);
}

export function mergeMessages(
  current: Message[],
  incoming: Message[],
): Message[] {
  if (incoming.length === 0) return current;
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(
    (left, right) =>
      left.createdAt.localeCompare(right.createdAt) ||
      left.id.localeCompare(right.id),
  );
}

export type MessagesAroundResult = {
  messages: Message[];
  targetFound: boolean;
};

const MESSAGE_CONTEXT_SIZE = 25;
const MESSAGE_CATCH_UP_LIMIT = 200;
export const MESSAGE_MAX_LENGTH = 4000;

function asMessageRows(
  data: MessageQueryResult['data'],
): MessageRow[] {
  if (!data) return [];
  return Array.isArray(data) ? data : [data];
}

/** Carrega as últimas mensagens ou o contexto ao redor de uma mensagem específica. */
export async function getMessagesAround(
  conversationId: string,
  targetMessageId?: string,
): Promise<MessagesAroundResult> {
  let target: MessageRow | null = null;

  if (targetMessageId) {
    const { data, error } = await withCompatibleMessageColumns((columns) =>
      getSupabase()
        .from('messages')
        .select(columns)
        .eq('conversation_id', conversationId)
        .eq('id', targetMessageId)
        .maybeSingle() as unknown as Promise<MessageQueryResult>,
    );
    if (error) throw error;
    target = asMessageRows(data)[0] ?? null;
  }

  if (!target) {
    const { data, error } = await withCompatibleMessageColumns((columns) =>
      getSupabase()
        .from('messages')
        .select(columns)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(50) as unknown as Promise<MessageQueryResult>,
    );
    if (error) throw error;
    return {
      messages: asMessageRows(data).map((row) => mapMessage(row)).reverse(),
      targetFound: !targetMessageId,
    };
  }

  const [before, after] = await Promise.all([
    withCompatibleMessageColumns((columns) =>
      getSupabase()
        .from('messages')
        .select(columns)
        .eq('conversation_id', conversationId)
        .lt('created_at', target!.created_at)
        .order('created_at', { ascending: false })
        .limit(MESSAGE_CONTEXT_SIZE) as unknown as Promise<MessageQueryResult>,
    ),
    withCompatibleMessageColumns((columns) =>
      getSupabase()
        .from('messages')
        .select(columns)
        .eq('conversation_id', conversationId)
        .gt('created_at', target!.created_at)
        .order('created_at', { ascending: true })
        .limit(MESSAGE_CONTEXT_SIZE) as unknown as Promise<MessageQueryResult>,
    ),
  ]);

  if (before.error) throw before.error;
  if (after.error) throw after.error;

  return {
    messages: [
      ...asMessageRows(before.data).map((row) => mapMessage(row)).reverse(),
      mapMessage(target),
      ...asMessageRows(after.data).map((row) => mapMessage(row)),
    ],
    targetFound: true,
  };
}

/** Recupera mensagens criadas desde o último registro conhecido após reconexão. */
export async function getMessagesSince(
  conversationId: string,
  afterCreatedAt: string | null,
): Promise<Message[]> {
  const { data, error } = await withCompatibleMessageColumns((columns) => {
    let query = getSupabase()
      .from('messages')
      .select(columns)
      .eq('conversation_id', conversationId);
    if (afterCreatedAt) query = query.gte('created_at', afterCreatedAt);
    return query
      .order('created_at', { ascending: true })
      .limit(MESSAGE_CATCH_UP_LIMIT) as unknown as Promise<MessageQueryResult>;
  });
  if (error) throw error;
  return asMessageRows(data).map((row) => mapMessage(row));
}

export async function sendMessage(
  conversationId: string,
  text: string,
): Promise<Message> {
  const body = text.trim();
  if (!body) throw new Error('Escreva uma mensagem antes de enviar.');
  if (body.length > MESSAGE_MAX_LENGTH) {
    throw new Error(
      `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`,
    );
  }

  const { data, error } = await withCompatibleMessageColumns((columns) =>
    getSupabase()
      .from('messages')
      .insert({ conversation_id: conversationId, body })
      .select(columns)
      .single() as unknown as Promise<MessageQueryResult>,
  );
  if (error) throw error;
  const row = asMessageRows(data)[0];
  if (!row) throw new Error('O servidor não retornou a mensagem enviada.');
  return mapMessage(row);
}

export type AttachmentInput = {
  kind: 'audio' | 'file';
  mime: string;
  blob: Blob;
  durationMs?: number;
  name?: string;
};

/** Envia PDF/JPEG pelo bucket privado após criar a mensagem que autoriza o upload. */
async function sendFileAttachment(
  conversationId: string,
  userId: string,
  attachment: AttachmentInput,
  mime: string,
): Promise<Message> {
  const extension = mime === 'application/pdf' ? 'pdf' : 'jpg';
  const messageId = crypto.randomUUID();
  const path = `${conversationId}/${userId}/${messageId}/${crypto.randomUUID()}.${extension}`;
  const supabase = getSupabase();

  const { data, error } = await withCompatibleMessageColumns((columns) =>
    supabase
      .from('messages')
      .insert({
        id: messageId,
        conversation_id: conversationId,
        kind: 'file',
        attachment_path: path,
        attachment_mime: mime,
        attachment_size: attachment.blob.size,
        body: `📎 ${attachment.name}`,
        attachment_name: attachment.name,
      })
      .select(columns)
      .single() as unknown as Promise<MessageQueryResult>,
  );
  if (error) throw error;
  const row = asMessageRows(data)[0];
  if (!row) throw new Error('O servidor não retornou a mensagem do anexo.');

  const { error: uploadError } = await supabase.storage
    .from('message-attachments')
    .upload(path, attachment.blob, {
      contentType: mime,
      upsert: false,
      cacheControl: '31536000',
    });
  if (uploadError) {
    const { error: cleanupError } = await supabase.rpc('delete_message', {
      p_message_id: messageId,
    });
    if (cleanupError) {
      throw new Error('O upload falhou e a mensagem temporária não pôde ser removida. Avise a equipe de TI.');
    }
    throw uploadError;
  }

  return mapMessage(row);
}

/** Envia áudio pelo bucket legado; arquivos PDF/JPEG usam o bucket privado dedicado. */
export async function sendAttachment(
  conversationId: string,
  userId: string,
  attachment: AttachmentInput,
): Promise<Message> {
  if (messageSchemaLevel < 1) {
    throw new Error(
      'Áudios ainda não foram ativados no servidor. Avise a equipe de TI.',
    );
  }
  if (attachment.kind === 'file' && messageSchemaLevel < 2) {
    throw new Error(
      'O envio de arquivos ainda não foi ativado no servidor. Avise a equipe de TI.',
    );
  }

  const mime = attachment.mime.split(';')[0].trim();
  if (attachment.kind === 'file') {
    const extension = attachment.name?.split('.').pop()?.toLowerCase();
    const allowedExtensions =
      mime === 'application/pdf' ? ['pdf'] :
      mime === 'image/jpeg' ? ['jpg', 'jpeg'] : [];
    if (!allowedExtensions.length || !extension || !allowedExtensions.includes(extension)) {
      throw new Error('Anexe somente arquivos PDF ou JPEG com extensão correspondente ao tipo do arquivo.');
    }
    const maxSize = mime === 'application/pdf' ? 50 * 1024 * 1024 : 20 * 1024 * 1024;
    if (attachment.blob.size <= 0 || attachment.blob.size > maxSize) {
      throw new Error(mime === 'application/pdf'
        ? 'O PDF deve ter até 50 MiB.'
        : 'A imagem JPEG deve ter até 20 MiB.');
    }
    return sendFileAttachment(conversationId, userId, attachment, mime);
  }

  const extensions: Record<string, string> = {
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mp4': 'm4a',
    'audio/mpeg': 'mp3',
    'audio/aac': 'aac',
  };
  const path = `${conversationId}/${userId}/${crypto.randomUUID()}.${extensions[mime] ?? 'bin'}`;
  const supabase = getSupabase();
  const { error: uploadError } = await supabase.storage
    .from('chat-media')
    .upload(path, attachment.blob, {
      contentType: mime,
      upsert: false,
      cacheControl: '31536000',
    });
  if (uploadError) throw uploadError;

  const { data, error } = await withCompatibleMessageColumns((columns) =>
    supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        kind: 'audio',
        attachment_path: path,
        attachment_mime: mime,
        attachment_size: attachment.blob.size,
        body: '🎤 Áudio',
        audio_duration_ms: Math.round(attachment.durationMs ?? 0),
      })
      .select(columns)
      .single() as unknown as Promise<MessageQueryResult>,
  );
  if (error) throw error;
  const row = asMessageRows(data)[0];
  if (!row) throw new Error('O servidor não retornou o anexo enviado.');
  return mapMessage(row);
}

/** Indica se o banco já possui as colunas necessárias para anexos de arquivo. */
export function canSendFiles(): boolean {
  return messageSchemaLevel >= 2;
}
