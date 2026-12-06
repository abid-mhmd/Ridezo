export type NotificationCategory =
  'booking' | 'ride' | 'message' | 'account' | 'safety' | 'payment' | 'system';

export type NotificationDeliveryStatus =
  'pending' | 'delivered' | 'retrying' | 'failed';

export type NotificationFilterTab = 'all' | 'unread' | NotificationCategory;

export interface NotificationMetadata {
  rideId?: string;
  bookingId?: string;
  recurringRideId?: string;
  conversationId?: string;
  vehicleId?: string;
  routeLabel?: string;
  actionUrl?: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string | null;
  category: NotificationCategory;
  type: string;
  title: string;
  body: string;
  metadata: NotificationMetadata;
  isRead: boolean;
  readAt: string | null;
  channel: string;
  deliveryStatus: NotificationDeliveryStatus;
  attempts: number;
  createdAt: string;
}

export interface NotificationsListResponse {
  success: boolean;
  message: string;
  data: {
    notifications: NotificationItem[];
    unreadCount: number;
    categoryCounts: Record<string, number>;
  };
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MarkNotificationReadResponse {
  success: boolean;
  message: string;
  data: {
    notification: NotificationItem;
    unreadCount: number;
  };
}

export interface MarkAllNotificationsReadResponse {
  success: boolean;
  message: string;
  data: {
    updatedCount: number;
    unreadCount: number;
  };
}
