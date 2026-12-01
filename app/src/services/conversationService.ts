import type { PostgrestError } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import type { Conversation, ConversationSummary, ConversationType, Message, MessageKind } from '@/types';

const CONTEXT_SIZE = 25; // mensagens carregadas antes e depois da mensagem encontrada
const CATCH_UP_LIMIT = 200; // máximo de mensagens recuperadas de uma vez após reconectar
export const MESSAGE_MAX_LENGTH = 4000;

/** Texto gravado nas mensagens de áudio e arquivo (aparece na lista, na busca e nos avisos). */
export const AUDIO_MESSAGE_BODY = '🎤 Áudio';
export const FILE_MESSAGE_PREFIX = '📎 ';
export const CHAT_MEDIA_BUCKET = 'chat-media';

/** Linha de mensagem como vem do banco (também serve para o evento de tempo real). */
export type MessageRowData = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  // Fotos e áudios: podem faltar enquanto o script 20261109120000 não for aplicado
  kind?: string | null;
  attachment_path?: string | null;
  attachment_mime?: string | null;
  attachment_size?: number | null;
  audio_duration_ms?: number | null;
  image_width?: number | null;
  image_height?: number | null;
  // Arquivos (JPG/PDF): pode faltar enquanto o script 20261127130000 não for aplicado
  attachment_name?: string | null;
};
type MessageRow = MessageRowData & { sender: { full_name: string } | null };

const BASE_COLUMNS = 'id, conversation_id, sender_id, body, created_at, sender:profiles(full_name)';
const MEDIA_COLUMNS =
  'kind, attachment_path, attachment_mime, attachment_size, audio_duration_ms, image_width, image_height';

const FILE_COLUMNS = 'attachment_name';

// Colunas que o banco já tem: 2 = texto + áudio + arquivos, 1 = texto + áudio, 0 = só texto.
// Se faltar alguma (script ainda não aplicado), o app desce um nível e continua funcionando.
let columnLevel = 2;
const messageColumns = () =>
  [BASE_COLUMNS, columnLevel >= 1 ? MEDIA_COLUMNS : '', columnLevel >= 2 ? FILE_COLUMNS : '']
    .filter(Boolean)
    .join(', ');
const isMissingColumn = (error: PostgrestError | null) => error?.code === '42703' || error?.code === 'PGRST204';

type QueryResult = { data: unknown; error: PostgrestError | null };

/** Roda a consulta; se faltar coluna no banco, repete com menos colunas. */
async function withMessageColumns(run: (columns: string) => PromiseLike<QueryResult>): Promise<QueryResult> {
  let result = await run(messageColumns());
  while (columnLevel > 0 && isMissingColumn(result.error)) {
    columnLevel -= 1;
    result = await run(messageColumns());
  }
  return result;
}

/** false enquanto o script de arquivos (20261127130000) não for aplicado no banco. */
export const canSendFiles = () => columnLevel >= 2;

/** Monta a mensagem a partir da linha do banco ou do evento de tempo real. */
export function messageFromRow(row: MessageRowData, senderName: string): Message {
  const kind: MessageKind = row.kind === 'image' || row.kind === 'audio' || row.kind === 'file' ? row.kind : 'text';
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName,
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

function toMessage(row: MessageRow): Message {
  return messageFromRow(row, row.sender?.full_name ?? 'Colaborador');
}

const toMessages = (data: unknown) => ((data ?? []) as MessageRow[]).map(toMessage);

/**
 * Junta listas de mensagens sem repetir (o mesmo id pode chegar pela API e pelo tempo real)
 * e mantém a ordem cronológica.
 */
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  if (incoming.length === 0) return current;
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

/** Retorna a conversa, ou null se ela não existe ou o usuário não participa dela. */
export async function getConversation(conversationId: string): Promise<Conversation | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('conversations')
    .select('id, type')
    .eq('id', conversationId)
    .maybeSingle<{ id: string; type: ConversationType }>();
  if (error) throw error;
  if (!data) return null;

  const { data: title, error: titleError } = await supabase.rpc('conversation_display_title', {
    p_conversation_id: conversationId,
  });
  if (titleError) throw titleError;

  // Conversa individual: quem participa (para abrir o perfil do colega pelo topo)
  let memberIds: string[] | undefined;
  if (data.type === 'direct') {
    const { data: members } = await supabase.from('conversation_members').select('user_id').eq('conversation_id', conversationId);
    memberIds = ((members ?? []) as Array<{ user_id: string }>).map((member) => member.user_id);
  }
  return { id: data.id, type: data.type, title: (title as string | null) ?? 'Conversa', memberIds };
}

export type MessagesWindow = {
  messages: Message[];
  /** false quando a mensagem pedida não existe mais ou não está acessível */
  targetFound: boolean;
};

function messagesQuery(conversationId: string, columns: string) {
  return getSupabase().from('messages').select(columns).eq('conversation_id', conversationId);
}

/**
 * Carrega as mensagens em volta de uma mensagem (para abrir a conversa no ponto certo).
 * Sem mensagem alvo, carrega as mais recentes.
 */
export async function getMessagesAround(conversationId: string, targetMessageId?: string): Promise<MessagesWindow> {
  let target: MessageRow | null = null;
  if (targetMessageId) {
    const { data, error } = await withMessageColumns((columns) =>
      messagesQuery(conversationId, columns).eq('id', targetMessageId).maybeSingle(),
    );
    if (error) throw error;
    target = data as MessageRow | null;
  }

  if (!target) {
    const { data, error } = await withMessageColumns((columns) =>
      messagesQuery(conversationId, columns).order('created_at', { ascending: false }).limit(CONTEXT_SIZE * 2),
    );
    if (error) throw error;
    return { messages: toMessages(data).reverse(), targetFound: !targetMessageId };
  }

  const targetCreatedAt = target.created_at;
  const [before, after] = await Promise.all([
    withMessageColumns((columns) =>
      messagesQuery(conversationId, columns)
        .lt('created_at', targetCreatedAt)
        .order('created_at', { ascending: false })
        .limit(CONTEXT_SIZE),
    ),
    withMessageColumns((columns) =>
      messagesQuery(conversationId, columns)
        .gt('created_at', targetCreatedAt)
        .order('created_at', { ascending: true })
        .limit(CONTEXT_SIZE),
    ),
  ]);
  if (before.error) throw before.error;
  if (after.error) throw after.error;

  return {
    messages: [...toMessages(before.data).reverse(), toMessage(target), ...toMessages(after.data)],
    targetFound: true,
  };
}

/**
 * Exclui uma mensagem para todos os participantes. A autorização definitiva é aplicada
 * pela RPC; o frontend nunca decide permissões administrativas sozinho.
 *
 * O Storage é limpo após a exclusão lógica. Se a API falhar, a mensagem já estará
 * inacessível pelo RLS e o resultado sinaliza a limpeza pendente para acompanhamento.
 */
export type DeleteMessageResult = {
  deleted: boolean;
  storageCleanupPending: boolean;
};

export async function deleteMessage(messageId: string): Promise<DeleteMessageResult> {
  const supabase = getSupabase();
  const { data: message, error: readError } = await supabase
    .from('messages')
    .select('id, kind, attachment_path')
    .eq('id', messageId)
    .maybeSingle<{ id: string; kind: string | null; attachment_path: string | null }>();
  if (readError) throw readError;

  const { data: deleted, error: deleteError } = await supabase.rpc('delete_message', {
    p_message_id: messageId,
  });
  if (deleteError) throw deleteError;

  // A RPC registra a limpeza na mesma transação do soft-delete. O worker usa
  // service role apenas no servidor e reserva jobs do próprio usuário autenticado.
  if (message?.attachment_path || !deleted) {
    const { data: cleanup, error: cleanupError } = await supabase.functions.invoke(
      'process-message-storage-cleanup',
      { body: { messageId } },
    );
    return {
      deleted: Boolean(deleted),
      storageCleanupPending: Boolean(cleanupError || Number(cleanup?.pending ?? 0) > 0 || Number(cleanup?.failed ?? 0) > 0),
    };
  }
  return { deleted: Boolean(deleted), storageCleanupPending: false };
}

/** Tenta novamente jobs duráveis do usuário ao entrar/retomar uma conversa. */
export async function retryPendingMessageStorageCleanup(): Promise<void> {
  const { error } = await getSupabase().functions.invoke('process-message-storage-cleanup', {
    body: {},
  });
  if (error) throw error;
}

/** IDs ainda visíveis pelo usuário; RLS omite mensagens excluídas. */
export async function getVisibleMessageIds(conversationId: string, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const { data, error } = await getSupabase()
    .from('messages')
    .select('id')
    .eq('conversation_id', conversationId)
    .in('id', ids);
  if (error) throw error;
  return ((data ?? []) as Array<{ id: string }>).map((row) => row.id);
}

/**
 * Mensagens a partir de uma data (inclusive), para recuperar o que chegou enquanto
 * a conexão em tempo real estava caída. Repetições são removidas por mergeMessages.
 */
export async function getMessagesSince(conversationId: string, sinceIso: string | null): Promise<Message[]> {
  const { data, error } = await withMessageColumns((columns) => {
    let query = messagesQuery(conversationId, columns);
    if (sinceIso) query = query.gte('created_at', sinceIso);
    return query.order('created_at', { ascending: true }).limit(CATCH_UP_LIMIT);
  });
  if (error) throw error;
  return toMessages(data);
}

/** Busca uma mensagem completa (com nome de quem enviou). Null se não estiver acessível. */
export async function getMessageById(messageId: string): Promise<Message | null> {
  const { data, error } = await withMessageColumns((columns) =>
    getSupabase().from('messages').select(columns).eq('id', messageId).maybeSingle(),
  );
  if (error) throw error;
  return data ? toMessage(data as MessageRow) : null;
}

export async function sendMessage(conversationId: string, body: string): Promise<Message> {
  const text = body.trim();
  if (!text) throw new Error('Escreva uma mensagem antes de enviar.');
  if (text.length > MESSAGE_MAX_LENGTH) throw new Error(`A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`);

  const { data, error } = await withMessageColumns((columns) =>
    getSupabase().from('messages').insert({ conversation_id: conversationId, body: text }).select(columns).single(),
  );
  if (error) throw error;
  return toMessage(data as MessageRow);
}

// Fotos (tipo image) não são mais enviadas; as antigas continuam aparecendo na conversa.
// JPG e PDF vão como arquivo (tipo file).
export type AttachmentInput =
  | { kind: 'audio'; blob: Blob; mime: string; durationMs: number }
  | { kind: 'file'; blob: Blob; mime: string; name: string };

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'application/pdf': 'pdf',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/aac': 'aac',
};

/**
 * Cria a mensagem que autoriza o upload e envia PDF/JPEG ao bucket privado.
 * O caminho precisa conter conversa/remetente/mensagem/arquivo para satisfazer a policy.
 */
async function sendFileAttachment(
  conversationId: string,
  senderId: string,
  attachment: Extract<AttachmentInput, { kind: 'file' }>,
  mime: string,
): Promise<Message> {
  const extension = attachment.name.split('.').pop()?.toLowerCase();
  const safeExtension = mime === 'application/pdf' ? 'pdf' : extension === 'jpeg' ? 'jpeg' : 'jpg';
  const messageId = crypto.randomUUID();
  const path = `${conversationId}/${senderId}/${messageId}/${crypto.randomUUID()}.${safeExtension}`;
  const supabase = getSupabase();

  const { data, error } = await withMessageColumns((columns) =>
    supabase
      .from('messages')
      .insert({
        id: messageId,
        conversation_id: conversationId,
        sender_id: senderId,
        kind: 'file',
        attachment_path: path,
        attachment_mime: mime,
        attachment_size: attachment.blob.size,
        attachment_name: attachment.name,
        body: `${FILE_MESSAGE_PREFIX}${attachment.name}`,
      })
      .select(columns)
      .single() as unknown as Promise<QueryResult>,
  );
  if (error) throw error;
  if (!data) throw new Error('O servidor não retornou a mensagem do anexo.');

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

  // Só libera a notificação depois que o Storage confirmou o arquivo.
  // A RPC é idempotente para permitir nova tentativa em caso de timeout.
  const { error: completionError } = await supabase.rpc('complete_message_attachment_upload', {
    p_message_id: messageId,
  });
  if (completionError) {
    throw new Error('O arquivo foi enviado, mas não foi possível confirmar a entrega da mensagem. Tente atualizar a conversa.');
  }

  return toMessage(data as MessageRow);
}

/**
 * Envia áudio pelo bucket legado; PDF/JPEG usam o bucket privado dedicado.
 * Os limites são validados novamente aqui, mesmo que a interface já os valide.
 */
export async function sendAttachment(
  conversationId: string,
  senderId: string,
  input: AttachmentInput,
): Promise<Message> {
  if (columnLevel < 1) {
    throw new Error('Áudios ainda não foram ativados no servidor. Avise a equipe de TI.');
  }
  if (input.kind === 'file') {
    if (!canSendFiles()) {
      throw new Error('O envio de arquivos ainda não foi ativado no servidor. Avise a equipe de TI.');
    }
    const mime = input.mime.split(';')[0].trim();
    const extension = input.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = mime === 'application/pdf'
      ? ['pdf']
      : mime === 'image/jpeg'
        ? ['jpg', 'jpeg']
        : [];
    if (!allowedExtensions.length || !extension || !allowedExtensions.includes(extension)) {
      throw new Error('Anexe somente arquivos PDF ou JPEG com extensão correspondente ao tipo do arquivo.');
    }
    const maxSize = mime === 'application/pdf' ? 50 * 1024 * 1024 : 20 * 1024 * 1024;
    if (input.blob.size <= 0 || input.blob.size > maxSize) {
      throw new Error(mime === 'application/pdf'
        ? 'O PDF deve ter até 50 MiB.'
        : 'A imagem JPEG deve ter até 20 MiB.');
    }
    return sendFileAttachment(conversationId, senderId, input, mime);
  }

  const mime = input.mime.split(';')[0].trim();
  const path = `${conversationId}/${senderId}/${crypto.randomUUID()}.${EXTENSIONS[mime] ?? 'bin'}`;
  const supabase = getSupabase();
  const body = new Blob([input.blob], { type: mime });
  const upload = await supabase.storage
    .from(CHAT_MEDIA_BUCKET)
    .upload(path, body, { contentType: mime, upsert: false, cacheControl: '31536000' });
  if (upload.error) throw upload.error;

  const details = {
    body: AUDIO_MESSAGE_BODY,
    audio_duration_ms: Math.round(input.durationMs),
  };
  const { data, error } = await withMessageColumns((columns) =>
    supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        kind: 'audio',
        attachment_path: path,
        attachment_mime: mime,
        attachment_size: input.blob.size,
        ...details,
      })
      .select(columns)
      .single(),
  );
  if (error) throw error;
  return toMessage(data as MessageRow);
}

/** Mensagem clara quando o envio de áudio ou arquivo falha (com o código para a TI, se houver). */
export function getSendErrorMessage(error: unknown): string {
  // Erros de validação do próprio app já vêm com a frase pronta
  if (error instanceof Error && error.constructor === Error) return error.message;
  const err = error as { code?: string; message?: string; status?: number | string; statusCode?: number | string } | undefined;
  const message = err?.message ?? '';
  const status = String(err?.statusCode ?? err?.status ?? '');
  if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Sem conexão com a internet. Verifique a rede e tente de novo.';
  }
  if (status === '415' || /mime|not supported|content type/i.test(message)) {
    return 'O servidor ainda não aceita este tipo de arquivo. Avise a TI (rodar de novo o script 20261127130000).';
  }
  if (status === '413' || /too large|maximum allowed size|exceeded/i.test(message)) {
    return 'O arquivo excedeu o limite permitido (PDF: 50 MiB; JPEG: 20 MiB).';
  }
  if (/row-level security/i.test(message) || status === '403') {
    return 'Você não tem permissão para enviar arquivos nesta conversa. Saia e entre de novo; se continuar, avise a TI.';
  }
  if (status === '401' || /jwt|expired/i.test(message)) return 'Sua sessão expirou. Saia do app e entre de novo.';
  if (err?.code === '23514') return 'O servidor recusou o arquivo. Avise a TI (rodar de novo o script 20261127130000).';
  if (err?.code === 'PGRST204' || err?.code === '42703') {
    return 'O envio de arquivos ainda não foi ativado no servidor. Avise a equipe de TI.';
  }
  const code = err?.code ?? (status || undefined);
  return `Não foi possível enviar agora. Tente de novo.${code ? ` (código ${code})` : ''}`;
}

type ConversationSummaryRow = {
  conversation_id: string;
  title: string;
  conversation_type: ConversationType;
  last_activity_at: string;
  last_message_body: string | null;
  last_sender_id: string | null;
  last_sender_name: string | null;
  // Campos novos: podem faltar enquanto o script 20261107150000 não for aplicado
  unread_count?: number | null;
  avatar_path?: string | null;
  member_names?: string | null;
};

/** Conversas de que o usuário participa, da mais recente para a mais antiga. */
export async function listMyConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await getSupabase().rpc('list_my_conversations');
  if (error) throw error;
  return ((data ?? []) as ConversationSummaryRow[]).map((row) => ({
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

/** Marca a conversa como lida pelo usuário logado (o servidor confere se ele participa). */
export async function markConversationRead(conversationId: string): Promise<void> {
  const { error } = await getSupabase().rpc('mark_conversation_read', { p_conversation_id: conversationId });
  if (error) throw error;
}
