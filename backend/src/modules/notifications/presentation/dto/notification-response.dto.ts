import type { NotificationMetadata } from '../../domain/entities/notification.entity';
import type {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationType,
} from '../../domain/enums/notificaiton.enums';

export interface NotificationResponseDto {
  id: string;
  recipientId: string;
  actorId: string | null;
  category: NotificationCategory;
  type: NotificationType;
  title: string;
  body: string;
  metadata: NotificationMetadata;
  isRead: boolean;
  readAt: string | null;
  channel: NotificationChannel;
  deliveryStatus: NotificationDeliveryStatus;
  attempts: number;
  createdAt: string;
}
