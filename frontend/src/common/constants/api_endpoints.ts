export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',

    EMAIL_OTP: '/auth/email-otp',
    VERIFY_EMAIL_OTP: '/auth/verify-email-otp',
    RESEND_EMAIL_OTP: '/auth/resend-otp',

    FORGOT_PASSWORD: '/auth/forgot-password',
    VERIFY_RESET_OTP: '/auth/verify-reset-otp',
    RESET_PASSWORD: '/auth/reset-password',

    GOOGLE: '/auth/google',
    GOOGLE_CALLBACK: '/auth/google/callback',
  },

  USERS: {
    ME: '/users/me',
    PROFILE: '/users/profile',
    PROFILE_PHOTO: '/users/profile/photo',
  },

  ADMIN: {
    LOGIN: '/admin/login',
    REFRESH: '/admin/refresh',
    LOGOUT: '/admin/logout',

    USERS: '/admin/users',
    USER_BY_ID: (userId: string) =>
      `/admin/users/${encodeURIComponent(userId)}`,
    UPDATE_USER_STATUS: (userId: string) =>
      `/admin/users/${encodeURIComponent(userId)}/status`,
    RIDES: '/admin/rides',
    RIDE_BY_ID: (rideId: string) => `/admin/rides/${rideId}`,
    CANCEL_RIDE: (rideId: string) => `/admin/rides/${rideId}/cancel`,
    BOOKINGS: '/admin/bookings',
    VEHICLES: '/admin/vehicles',
    VEHICLE_BY_ID: (vehicleId: string) => `/admin/vehicles/${vehicleId}`,
    REVIEW_VEHICLE_DOCUMENT: (vehicleId: string, documentId: string) =>
      `/admin/vehicles/${vehicleId}/documents/${documentId}/review`,
    UPDATE_VEHICLE_STATUS: (vehicleId: string) =>
      `/admin/vehicles/${vehicleId}/status`,

    RECURRING_RIDES: '/admin/recurring-rides',
    RECURRING_RIDE_BY_ID: (id: string) =>
      `/admin/recurring-rides/${encodeURIComponent(id)}`,
    UPDATE_RECURRING_RIDE_STATUS: (id: string) =>
      `/admin/recurring-rides/${encodeURIComponent(id)}/status`,
    RUN_RECURRING_GENERATION: '/admin/recurring-rides/run-generation',
    SAFETY_INCIDENTS: '/admin/safety/incidents',
    SAFETY_INCIDENT_BY_ID: (incidentId: string) =>
      `/admin/safety/incidents/${encodeURIComponent(incidentId)}`,
    PAYMENTS: '/admin/payments',
    PAYMENT_SUMMARY: '/admin/payments/summary',
    PAYMENT_BY_ID: (paymentId: string) =>
      `/admin/payments/${encodeURIComponent(paymentId)}`,
    PROCESS_PAYMENT_REFUND: (paymentId: string) =>
      `/admin/payments/${encodeURIComponent(paymentId)}/refund`,
    REVIEWS: '/admin/reviews',
    REVIEW_SUMMARY: '/admin/reviews/summary',
    REVIEW_BY_ID: (reviewId: string) =>
      `/admin/reviews/${encodeURIComponent(reviewId)}`,
    UPDATE_REVIEW_STATUS: (reviewId: string) =>
      `/admin/reviews/${encodeURIComponent(reviewId)}/status`,
  },

  RECURRING_RIDES: {
    ROOT: '/recurring-rides',
    MY_TEMPLATES: '/recurring-rides/my-templates',
    MY_SUBSCRIPTIONS: '/recurring-rides/my-subscriptions',
    BY_ID: (id: string) => `/recurring-rides/${id}`,
    STATUS: (id: string) => `/recurring-rides/${id}/status`,
    SUBSCRIPTIONS: (id: string) => `/recurring-rides/${id}/subscriptions`,
    RESPOND_SUBSCRIPTION: (subId: string) =>
      `/recurring-rides/subscriptions/${subId}/respond`,
    CANCEL_SUBSCRIPTION: (subId: string) =>
      `/recurring-rides/subscriptions/${subId}/cancel`,
  },

  NOTIFICATIONS: {
    BASE: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    MARK_ALL_READ: '/notifications/read-all',
    MARK_READ: (notificationId: string) =>
      `/notifications/${notificationId}/read`,
  },

  CHAT: {
    CONVERSATIONS: '/chat/conversations',
    CONVERSATION_MESSAGES: (conversationId: string) =>
      `/chat/conversations/${conversationId}/messages`,
    MARK_READ: (conversationId: string) =>
      `/chat/conversations/${conversationId}/read`,
  },

  SAFETY: {
    SOS: '/safety/sos',
    CONFIRM_SAFE: '/safety/confirm-safe',
    REPORTS: '/safety/reports',
    MY_INCIDENTS: '/safety/incidents/me',
    INCIDENT_BY_ID: (incidentId: string) =>
      `/safety/incidents/${encodeURIComponent(incidentId)}`,
  },

  PAYMENTS: {
    CREATE_ORDER: '/payments/orders',
    VERIFY: '/payments/verify',
    MY_PAYMENTS: '/payments/my',
    BY_BOOKING: (bookingId: string) =>
      `/payments/booking/${encodeURIComponent(bookingId)}`,
    REQUEST_REFUND: (paymentId: string) =>
      `/payments/${encodeURIComponent(paymentId)}/refund-request`,
  },

  REVIEWS: {
    BASE: '/reviews',
    ME: '/reviews/me',
    BY_BOOKING: (bookingId: string) =>
      `/reviews/booking/${encodeURIComponent(bookingId)}`,
    BY_USER: (userId: string) => `/reviews/user/${encodeURIComponent(userId)}`,
  },
} as const;
