export const CHAT_ENDPOINTS = {
  BASE: 'chat',
  CONVERSATIONS: 'conversations',
  CONVERSATION_MESSAGES: 'conversations/:conversationId/messages',
  MARK_CONVERSATION_READ: 'conversations/:conversationId/read',
} as const;
