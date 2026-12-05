import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from '../../domain/repositories/conversation.repository';
import {
  MESSAGE_REPOSITORY,
  type IMessageRepository,
} from '../../domain/repositories/message.repository';
import type { ListMessagesQueryDto } from '../dto/list-messages-query.dto';
import type {
  GetConversationMessagesResult,
  IGetConversationMessagesUseCase,
} from '../interfaces/get-conversation-messages.use-case.interface';

@Injectable()
export class GetConversationMessagesUseCase implements IGetConversationMessagesUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly _messageRepository: IMessageRepository,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
    query: ListMessagesQueryDto,
  ): Promise<GetConversationMessagesResult> {
    const conversation =
      await this._conversationRepository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    if (!conversation.participants.includes(userId)) {
      throw new ForbiddenException(
        'You do not have access to this conversation.',
      );
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 30;

    const result = await this._messageRepository.findByConversation({
      conversationId,
      page,
      limit,
    });

    return {
      items: result.items,
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}
