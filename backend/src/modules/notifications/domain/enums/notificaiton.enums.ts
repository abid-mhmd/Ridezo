export enum NotificationCategory {
  BOOKING = 'booking',
  RIDE = 'ride',
  MESSAGE = 'message',
  ACCOUNT = 'account',
  SAFETY = 'safety',
  PAYMENT = 'payment',
  SYSTEM = 'system',
}

export enum NotificationType {
  // Booking events
  BOOKING_REQUESTED = 'booking_requested',
  BOOKING_ACCEPTED = 'booking_accepted',
  BOOKING_REJECTED = 'booking_rejected',
  BOOKING_CANCELLED = 'booking_cancelled',

  // Ride & recurring ride events
  RIDE_CANCELLED = 'ride_cancelled',
  RECURRING_SUBSCRIPTION_REQUESTED = 'recurring_subscription_requested',
  RECURRING_SUBSCRIPTION_APPROVED = 'recurring_subscription_approved',
  RECURRING_SUBSCRIPTION_REJECTED = 'recurring_subscription_rejected',
  TRIP_STARTED = 'trip_started',
  TRIP_COMPLETED = 'trip_completed',

  // Chat events
  NEW_MESSAGE = 'new_message',

  // Account & vehicle verification events
  IDENTITY_VERIFIED = 'identity_verified',
  IDENTITY_REJECTED = 'identity_rejected',
  VEHICLE_APPROVED = 'vehicle_approved',
  VEHICLE_REJECTED = 'vehicle_rejected',

  SAFETY_ALERT = 'safety_alert',
  PAYMENT_UPDATE = 'payment_update',
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
}

export enum NotificationChannel {
  IN_APP = 'in_app',
  PUSH = 'push',
  EMAIL = 'email',
  SMS = 'sms',
}

export enum NotificationDeliveryStatus {
  PENDING = 'pending',
  DELIVERED = 'delivered',
  RETRYING = 'retrying',
  FAILED = 'failed',
}
