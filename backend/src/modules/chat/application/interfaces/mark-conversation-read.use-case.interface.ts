export const MARK_CONVERSATION_READ_USE_CASE = Symbol(
  'MARK_CONVERSATION_READ_USE_CASE',
);

export interface MarkConversationReadResult {
  conversationId: string;
  markedMessagesCount: number;
  totalUnread: number;
}

export interface IMarkConversationReadUseCase {
  execute(
    userId: string,
    conversationId: string,
  ): Promise<MarkConversationReadResult>;
}
