import type { NotificationEntity } from '../../domain/entities/notification.entity';
import type { NotificationResponseDto } from '../dto/notification-response.dto';

export class NotificationMapper {
  static toResponse(entity: NotificationEntity): NotificationResponseDto {
    return {
      id: entity.id,
      recipientId: entity.recipientId,
      actorId: entity.actorId,
      category: entity.category,
      type: entity.type,
      title: entity.title,
      body: entity.body,
      metadata: entity.metadata,
      isRead: entity.isRead,
      readAt: entity.readAt ? entity.readAt.toISOString() : null,
      channel: entity.channel,
      deliveryStatus: entity.deliveryStatus,
      attempts: entity.attempts,
      createdAt: entity.createdAt.toISOString(),
    };
  }

  static toResponseList(
    entities: NotificationEntity[],
  ): NotificationResponseDto[] {
    return entities.map((entity) => this.toResponse(entity));
  }
}
