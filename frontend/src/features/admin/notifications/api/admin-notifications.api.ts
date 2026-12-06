import { apiRequest } from '../../../../api/http';
import type {
  NotificationCategory,
  NotificationDeliveryStatus,
  NotificationItem,
} from '../../../notifications/types/notification.types';

export interface AdminNotificationCounts {
  total: number;
  pending: number;
  delivered: number;
  retrying: number;
  failed: number;
  unread: number;
}

export interface AdminNotificationsResponse {
  success: boolean;
  message: string;
  data: {
    notifications: NotificationItem[];
    counts: AdminNotificationCounts;
  };
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface BroadcastAnnouncementResponse {
  success: boolean;
  message: string;
  data: {
    targetedCount: number;
    sentCount: number;
  };
}

export async function getAdminNotifications(params: {
  page?: number;
  limit?: number;
  search?: string;
  category?: NotificationCategory;
  deliveryStatus?: NotificationDeliveryStatus;
  unreadOnly?: boolean;
}): Promise<AdminNotificationsResponse> {
  const sp = new URLSearchParams();
  sp.set('page', String(params.page ?? 1));
  sp.set('limit', String(params.limit ?? 15));
  if (params.search?.trim()) sp.set('search', params.search.trim());
  if (params.category) sp.set('category', params.category);
  if (params.deliveryStatus) sp.set('deliveryStatus', params.deliveryStatus);
  if (params.unreadOnly) sp.set('unreadOnly', 'true');

  return apiRequest<AdminNotificationsResponse>(
    `/admin/notifications?${sp.toString()}`,
  );
}

export async function sendAdminAnnouncement(payload: {
  title: string;
  body: string;
  category: NotificationCategory;
  recipientId?: string;
}): Promise<BroadcastAnnouncementResponse> {
  return apiRequest<BroadcastAnnouncementResponse>(
    '/admin/notifications/broadcast',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}
