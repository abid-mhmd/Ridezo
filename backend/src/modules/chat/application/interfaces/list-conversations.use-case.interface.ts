import type { ConversationEntity } from '../../domain/entities/conversation.entity';
import type { ListConversationsQueryDto } from '../dto/list-conversations-query.dto';

export const LIST_CONVERSATIONS_USE_CASE = Symbol(
  'LIST_CONVERSATIONS_USE_CASE',
);

export interface ListConversationsResult {
  items: ConversationEntity[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  totalUnread: number;
}

export interface IListConversationsUseCase {
  execute(
    userId: string,
    query: ListConversationsQueryDto,
  ): Promise<ListConversationsResult>;
}
