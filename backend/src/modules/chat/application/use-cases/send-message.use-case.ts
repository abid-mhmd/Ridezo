import {
  BadRequestException,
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
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import type { MessageEntity } from '../../domain/entities/message.entity';
import { MessageType } from '../../domain/enums/chat.enums';
import {
  CONVERSATION_REPOSITORY,
  type IConversationRepository,
} from '../../domain/repositories/conversation.repository';
import {
  MESSAGE_REPOSITORY,
  type IMessageRepository,
} from '../../domain/repositories/message.repository';
import type { SendMessageDto } from '../dto/send-message.dto';
import type { ISendMessageUseCase } from '../interfaces/send-message.use-case.interface';

@Injectable()
export class SendMessageUseCase implements ISendMessageUseCase {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly _messageRepository: IMessageRepository,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    senderId: string,
    conversationId: string,
    dto: SendMessageDto,
  ): Promise<MessageEntity> {
    const trimmedContent = dto.content.trim();
    if (!trimmedContent) {
      throw new BadRequestException('Message content cannot be empty.');
    }
    const conversation =
      await this._conversationRepository.findById(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    if (!conversation.participants.includes(senderId)) {
      throw new ForbiddenException(
        'You are not a participant in this conversation.',
      );
    }
    const recipientId = conversation.participants.find((id) => id !== senderId);
    if (!recipientId) {
      throw new BadRequestException('Conversation recipient not found.');
    }
    const message = await this._messageRepository.create({
      conversationId,
      rideId: conversation.rideId,
      senderId,
      type: MessageType.TEXT,
      content: trimmedContent,
    });
    const updatedConversation =
      await this._conversationRepository.updateLastMessage({
        conversationId,
        senderId,
        recipientId,
        lastMessageText: trimmedContent.slice(0, 500),
        lastMessageAt: message.createdAt,
      });
    this._realtimeEmitter.emitToConversation(
      conversationId,
      REALTIME_EVENTS.MESSAGE_NEW,
      message,
    );

    if (updatedConversation) {
      this._realtimeEmitter.emitToUser(
        senderId,
        REALTIME_EVENTS.CONVERSATION_UPDATED,
        updatedConversation,
      );
      this._realtimeEmitter.emitToUser(
        recipientId,
        REALTIME_EVENTS.CONVERSATION_UPDATED,
        updatedConversation,
      );
    }
    await this._createNotificationUseCase.execute({
      recipientId,
      actorId: senderId,
      category: NotificationCategory.MESSAGE,
      type: NotificationType.NEW_MESSAGE,
      title: 'New ride message',
      body: trimmedContent.slice(0, 140),
      metadata: {
        rideId: conversation.rideId,
        conversationId,
        actionUrl: `/messages?conversationId=${conversationId}`,
      },
    });
    return message;
  }
}
