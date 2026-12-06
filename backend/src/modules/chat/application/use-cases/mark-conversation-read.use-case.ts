import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { REALTIME_EVENTS } from '../../../../infrastructure/realtime/realtime.constants';
import {
  REALTIME_EMITTER,
  type IRealtimeEmitter,
} from '../../../../infrastructure/realtime/realtime.port';
import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from '../../domain/repositories/conversation.repository';
import {
  MESSAGE_REPOSITORY,
  type IMessageRepository,
} from '../../domain/repositories/message.repository';
import type {
  IMarkConversationReadUseCase,
  MarkConversationReadResult,
} from '../interfaces/mark-conversation-read.use-case.interface';

@Injectable()
export class MarkConversationReadUseCase implements IMarkConversationReadUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly _messageRepository: IMessageRepository,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
  ): Promise<MarkConversationReadResult> {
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
    const readAt = new Date();
    const [markedMessagesCount] = await Promise.all([
      this._messageRepository.markConversationMessagesAsRead(
        conversationId,
        userId,
        readAt,
      ),
      this._conversationRepository.resetUnreadCount(conversationId, userId),
    ]);
    const totalUnread =
      await this._conversationRepository.countTotalUnreadForUser(userId);

    this._realtimeEmitter.emitToConversation(
      conversationId,
      REALTIME_EVENTS.MESSAGES_READ,
      {
        conversationId,
        readerId: userId,
        readAt: readAt.toISOString(),
      },
    );
    return {
      conversationId,
      markedMessagesCount,
      totalUnread,
    };
  }
}
