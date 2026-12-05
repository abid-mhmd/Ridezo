import type { ConversationEntity } from '../../domain/entities/conversation.entity';
import type { MessageEntity } from '../../domain/entities/message.entity';
import type { ConversationResponseDto } from '../dto/conversation-response.dto';
import type { MessageResponseDto } from '../dto/message-response.dto';

export class ChatMapper {
  static toConversationResponse(
    entity: ConversationEntity,
    currentUserId: string,
  ): ConversationResponseDto {
    return {
      id: entity.id,
      rideId: entity.rideId,
      driverId: entity.driverId,
      passengerId: entity.passengerId,
      participants: entity.participants,
      status: entity.status,
      lastMessageText: entity.lastMessageText,
      lastMessageAt: entity.lastMessageAt
        ? entity.lastMessageAt.toISOString()
        : null,
      lastMessageSenderId: entity.lastMessageSenderId,
      unreadCount: entity.unreadCounts[currentUserId] ?? 0,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }

  static toConversationResponseList(
    entities: ConversationEntity[],
    currentUserId: string,
  ): ConversationResponseDto[] {
    return entities.map((entity) =>
      this.toConversationResponse(entity, currentUserId),
    );
  }

  static toMessageResponse(entity: MessageEntity): MessageResponseDto {
    return {
      id: entity.id,
      conversationId: entity.conversationId,
      rideId: entity.rideId,
      senderId: entity.senderId,
      type: entity.type,
      content: entity.content,
      readBy: entity.readBy.map((receipt) => ({
        userId: receipt.userId,
        readAt: receipt.readAt.toISOString(),
      })),
      createdAt: entity.createdAt.toISOString(),
    };
  }

  static toMessageResponseList(
    entities: MessageEntity[],
  ): MessageResponseDto[] {
    return entities.map((entity) => this.toMessageResponse(entity));
  }
}
