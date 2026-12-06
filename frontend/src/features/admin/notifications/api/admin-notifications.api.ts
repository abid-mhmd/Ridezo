import type {
  NotificationCategory,
  NotificationDeliveryStatus,
  NotificationItem,
} from '../../../notifications/types/notification.types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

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

async function adminFetch<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as
    | (T & { message?: string | string[] })
    | { message?: string | string[] }
    | null;

  if (!response.ok || !payload) {
    const rawMsg = payload?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || 'Admin notifications request failed.';
    throw new Error(msg);
  }

  return payload as T;
}

export async function getAdminNotifications(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    search?: string;
    category?: NotificationCategory;
    deliveryStatus?: NotificationDeliveryStatus;
    unreadOnly?: boolean;
  },
): Promise<AdminNotificationsResponse> {
  const sp = new URLSearchParams();
  sp.set('page', String(params.page ?? 1));
  sp.set('limit', String(params.limit ?? 15));
  if (params.search?.trim()) sp.set('search', params.search.trim());
  if (params.category) sp.set('category', params.category);
  if (params.deliveryStatus) sp.set('deliveryStatus', params.deliveryStatus);
  if (params.unreadOnly) sp.set('unreadOnly', 'true');

  return adminFetch<AdminNotificationsResponse>(
    `/admin/notifications?${sp.toString()}`,
    accessToken,
  );
}

export async function sendAdminAnnouncement(
  accessToken: string,
  payload: {
    title: string;
    body: string;
    category: NotificationCategory;
    recipientId?: string;
  },
): Promise<BroadcastAnnouncementResponse> {
  return adminFetch<BroadcastAnnouncementResponse>(
    '/admin/notifications/broadcast',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}
