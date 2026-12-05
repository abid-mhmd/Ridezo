import { apiRequest } from '../../../api/http';
import { API_ENDPOINTS } from '../../../common/constants/api_endpoints';
import type {
  MarkAllNotificationsReadResponse,
  MarkNotificationReadResponse,
  NotificationCategory,
  NotificationsListResponse,
} from '../types/notification.types';

export interface GetNotificationsParams {
  category?: NotificationCategory;
  unreadOnly?: boolean;
  page?: number;
  limit?: number;
}

export async function getNotifications(
  params: GetNotificationsParams = {},
): Promise<NotificationsListResponse> {
  const searchParams = new URLSearchParams();

  if (params.category) {
    searchParams.set('category', params.category);
  }
  if (params.unreadOnly) {
    searchParams.set('unreadOnly', 'true');
  }
  searchParams.set('page', String(params.page ?? 1));
  searchParams.set('limit', String(params.limit ?? 20));

  const query = searchParams.toString();
  return apiRequest<NotificationsListResponse>(
    `${API_ENDPOINTS.NOTIFICATIONS.BASE}?${query}`,
  );
}

export async function markNotificationRead(
  notificationId: string,
): Promise<MarkNotificationReadResponse> {
  return apiRequest<MarkNotificationReadResponse>(
    API_ENDPOINTS.NOTIFICATIONS.MARK_READ(notificationId),
    { method: 'PATCH' },
  );
}

export async function markAllNotificationsRead(): Promise<MarkAllNotificationsReadResponse> {
  return apiRequest<MarkAllNotificationsReadResponse>(
    API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ,
    { method: 'PATCH' },
  );
}
