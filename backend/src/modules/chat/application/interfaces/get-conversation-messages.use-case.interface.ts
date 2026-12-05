import type { MessageEntity } from '../../domain/entities/message.entity';
import type { ListMessagesQueryDto } from '../dto/list-messages-query.dto';

export const GET_CONVERSATION_MESSAGES_USE_CASE = Symbol(
  'GET_CONVERSATION_MESSAGES_USE_CASE',
);

export interface GetConversationMessagesResult {
  items: MessageEntity[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface IGetConversationMessagesUseCase {
  execute(
    userId: string,
    conversationId: string,
    query: ListMessagesQueryDto,
  ): Promise<GetConversationMessagesResult>;
}
