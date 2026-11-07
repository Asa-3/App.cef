export type ConversationType = 'direct' | 'group';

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

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
};
