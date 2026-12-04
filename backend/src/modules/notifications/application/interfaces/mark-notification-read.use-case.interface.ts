import type { NotificationEntity } from '../../domain/entities/notification.entity';

export const MARK_NOTIFICATION_READ_USE_CASE = Symbol(
  'MARK_NOTIFICATION_READ_USE_CASE',
);

export interface MarkNotificationReadResult {
  notification: NotificationEntity;
  unreadCount: number;
}

export interface IMarkNotificationReadUseCase {
  execute(
    userId: string,
    notificationId: string,
  ): Promise<MarkNotificationReadResult>;
}
