import type { MessageEntity } from '../entities/message.entity';
import type { MessageType } from '../enums/chat.enums';

export const MESSAGE_REPOSITORY = Symbol('MESSAGE_REPOSITORY');

export interface CreateMessageData {
  conversationId: string;
  rideId: string;
  senderId: string;
  type?: MessageType;
  content: string;
}

export interface FindConversationMessagesParams {
  conversationId: string;
  page: number;
  limit: number;
}

export interface PaginatedMessagesResult {
  items: MessageEntity[];
  total: number;
}

export interface IMessageRepository {
  create(data: CreateMessageData): Promise<MessageEntity>;
  findByConversation(
    params: FindConversationMessagesParams,
  ): Promise<PaginatedMessagesResult>;
  markConversationMessagesAsRead(
    conversationId: string,
    readerId: string,
    readAt: Date,
  ): Promise<number>;
}
