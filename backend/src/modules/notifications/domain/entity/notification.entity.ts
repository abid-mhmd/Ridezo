import {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationType,
} from '../enums/notificaiton.enums';

export interface NotificationMetadata {
  rideId?: string;
  bookingId?: string;
  recurringRideId?: string;
  conversationId?: string;
  vehicleId?: string;
  routeLabel?: string;
  actionUrl?: string;
}

export interface NotificationEntity {
  readonly id: string;
  readonly recipientId: string;
  readonly actorId: string | null;
  readonly category: NotificationCategory;
  readonly type: NotificationType;
  readonly title: string;
  readonly body: string;
  readonly metadata: NotificationMetadata;
  readonly isRead: boolean;
  readonly readAt: Date | null;
  readonly channel: NotificationChannel;
  readonly deliveryStatus: NotificationDeliveryStatus;
  readonly attempts: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
