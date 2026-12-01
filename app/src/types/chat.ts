export type ConversationType = 'direct' | 'group';

export type MessageKind = 'text' | 'image' | 'audio' | 'file';

export type MessageAttachment = {
  path: string;
  mime: string | null;
  size: number | null;
  durationMs: number | null;
  width: number | null;
  height: number | null;
  name: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
  kind: MessageKind;
  attachment: MessageAttachment | null;
};

export type Conversation = {
  id: string;
  type: ConversationType;
  title: string;
};

export type ConversationSummary = {
  conversationId: string;
  title: string;
  conversationType: ConversationType;
  lastActivityAt: string;
  lastMessageBody: string | null;
  lastSenderId: string | null;
  lastSenderName: string | null;
  unreadCount: number;
  avatarPath: string | null;
  memberNames: string;
};

export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'offline';

export type SearchMessageResult = {
  messageId: string;
  conversationId: string;
  conversationTitle: string;
  conversationType: ConversationType;
  senderId: string;
  senderName: string;
  createdAt: string;
  snippet: string;
};

export type SearchConversationResult = {
  conversationId: string;
  title: string;
  conversationType: ConversationType;
  lastMessageAt: string | null;
};

export type SearchResults = {
  conversations: SearchConversationResult[];
  messages: SearchMessageResult[];
};
