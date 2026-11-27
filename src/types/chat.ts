export type ConversationType = 'direct' | 'group';

/** Estado da conexão em tempo real, mostrado ao usuário quando não está tudo bem. */
export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline';

export type ConversationSummary = {
  conversationId: string;
  title: string;
  conversationType: ConversationType;
  lastActivityAt: string;
  lastMessageBody: string | null;
  lastSenderId: string | null;
  lastSenderName: string | null;
  /** Mensagens de outras pessoas ainda não lidas (o servidor conta até 100). */
  unreadCount: number;
  /** Foto da outra pessoa (só em conversa individual). */
  avatarPath: string | null;
  /** Nomes dos outros participantes, separados por vírgula (para a pesquisa). */
  memberNames: string;
};

export type MessageSearchResult = {
  messageId: string;
  conversationId: string;
  conversationTitle: string;
  conversationType: ConversationType;
  senderId: string;
  senderName: string;
  createdAt: string;
  /** Trecho com os termos encontrados entre ⟦ e ⟧ */
  snippet: string;
};

export type ConversationSearchResult = {
  conversationId: string;
  title: string;
  conversationType: ConversationType;
  lastMessageAt: string | null;
};

export type SearchResults = {
  conversations: ConversationSearchResult[];
  messages: MessageSearchResult[];
};

export type Conversation = {
  id: string;
  type: ConversationType;
  title: string;
};

export type MessageKind = 'text' | 'image' | 'audio' | 'file';

/** Arquivo de uma mensagem de foto, áudio ou documento (guardado no Storage privado chat-media). */
export type MessageAttachment = {
  path: string;
  mime: string | null;
  size: number | null;
  durationMs: number | null;
  width: number | null;
  height: number | null;
  /** Nome original do arquivo (só em documentos JPG/PDF). */
  name: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  /** Em mídia traz "📷 Foto", "🎤 Áudio" ou "📎 nome.pdf" (usado na lista, busca e avisos). */
  body: string;
  createdAt: string;
  kind: MessageKind;
  attachment: MessageAttachment | null;
};

/** Situação de uma mensagem enviada por mim (as "listras" do balão). */
export type DeliveryStatus = 'sent' | 'delivered' | 'read';

/** Até onde outro participante recebeu e leu a conversa. */
export type MemberReceipt = {
  userId: string;
  /** Mensagens anteriores à entrada da pessoa não esperam por ela. */
  joinedAt: string;
  deliveredAt: string | null;
  readAt: string | null;
};
