import type {
  NotificationEntity,
  NotificationMetadata,
} from '../entities/notification.entity';
import type {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationType,
} from '../enums/notificaiton.enums';

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICAION_REPOSITORY');
export interface CreateNotificationData {
  recipientId: string;
  actorId?: string | null;
  category: NotificationCategory;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: NotificationMetadata;
  channel?: NotificationChannel;
  deliveryStatus?: NotificationDeliveryStatus;
}
export interface FindUserNotificationsParams {
  recipientId: string;
  category?: NotificationCategory;
  unreadOnly?: boolean;
  page: number;
  limit: number;
}

export interface PaginatedNotificationsResult {
  items: NotificationEntity[];
  total: number;
  unreadCount: number;
  categoryCounts: Record<string, number>;
}
export interface AdminFindNotificationsParams {
  page: number;
  limit: number;
  search?: string;
  category?: NotificationCategory;
  deliveryStatus?: NotificationDeliveryStatus;
  unreadOnly?: boolean;
}

export interface AdminNotificationCounts {
  total: number;
  pending: number;
  delivered: number;
  retrying: number;
  failed: number;
  unread: number;
}

export interface AdminNotificationsResult {
  items: NotificationEntity[];
  total: number;
  counts: AdminNotificationCounts;
}

export interface INotificationRepository {
  create(data: CreateNotificationData): Promise<NotificationEntity>;
  findByRecipient(
    params: FindUserNotificationsParams,
  ): Promise<PaginatedNotificationsResult>;
  findAll(
    params: AdminFindNotificationsParams,
  ): Promise<AdminNotificationsResult>;
  countUnreadByRecipient(recipientId: string): Promise<number>;
  markAsRead(
    id: string,
    recipientId: string,
    readAt: Date,
  ): Promise<NotificationEntity | null>;
  markAllAsRead(recipientId: string, readAt: Date): Promise<number>;
}
