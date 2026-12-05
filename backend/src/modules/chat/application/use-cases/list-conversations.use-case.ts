import { Inject, Injectable } from '@nestjs/common';

import { ConversationFilter } from '../../domain/enums/chat.enums';
import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from '../../domain/repositories/conversation.repository';
import type { ListConversationsQueryDto } from '../dto/list-conversations-query.dto';
import type {
  IListConversationsUseCase,
  ListConversationsResult,
} from '../interfaces/list-conversations.use-case.interface';

@Injectable()
export class ListConversationsUseCase implements IListConversationsUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
  ) {}

  async execute(
    userId: string,
    query: ListConversationsQueryDto,
  ): Promise<ListConversationsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const unreadOnly = query.filter === ConversationFilter.UNREAD;

    const [result, totalUnread] = await Promise.all([
      this._conversationRepository.findByUser({
        userId,
        unreadOnly,
        page,
        limit,
      }),
      this._conversationRepository.countTotalUnreadForUser(userId),
    ]);

    return {
      items: result.items,
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
      totalUnread,
    };
  }
}
