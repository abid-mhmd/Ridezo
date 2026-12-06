import type { NotificationEntity } from '../../domain/entities/notification.entity';
import type { ListNotificationsQueryDto } from '../dto/list-notification-query.dto';

export const LIST_NOTIFICATIONS_USE_CASE = Symbol(
  'LIST_NOTIFICATIONS_USE_CASE',
);

export interface ListNotificationsResult {
  items: NotificationEntity[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  unreadCount: number;
  categoryCounts: Record<string, number>;
}

export interface IListNotificationsUseCase {
  execute(
    userId: string,
    query: ListNotificationsQueryDto,
  ): Promise<ListNotificationsResult>;
}
