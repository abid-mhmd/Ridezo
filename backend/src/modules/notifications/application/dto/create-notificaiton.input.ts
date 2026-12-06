import type { NotificationMetadata } from '../../domain/entities/notification.entity';
import type {
  NotificationType,
  NotificationChannel,
  NotificationCategory,
} from '../../domain/enums/notificaiton.enums';

export interface CreateNotificationInput {
  recipientId: string;
  actorId?: string | null;
  category: NotificationCategory;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: NotificationMetadata;
  channel?: NotificationChannel;
}
