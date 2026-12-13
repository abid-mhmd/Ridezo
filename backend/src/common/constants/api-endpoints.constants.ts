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
    IDENTITY_VERIFICATION: '/users/me/identity-verification',
  },

  ADMIN: {
    LOGIN: '/admin/login',
    REFRESH: '/admin/refresh',
    LOGOUT: '/admin/logout',

    USERS: '/admin/users',
    USER_BY_ID: '/:userId',
    UPDATE_USER_STATUS: '/:userId/status',
    REVIEW_USER_IDENTITY: '/:userId/identity-verification',
    RIDES: '/admin/rides',
    RIDE_BY_ID: ':rideId',
    CANCEL_RIDE: ':rideId/cancel',
    BOOKINGS: '/admin/bookings',
    VEHICLES: '/admin/vehicles',
    VEHICLE_BY_ID: '/:vehicleId',
    REVIEW_VEHICLE_DOCUMENT: ':vehicleId/documents/:documentId/review',
    UPDATE_VEHICLE_STATUS: '/:vehicleId/status',
    RECURRING_RIDES: 'admin/recurring-rides',
    RECURRING_RIDE_BY_ID: ':id',
    RECURRING_RIDE_STATUS: ':id/status',
    RUN_RECURRING_GENERATION: 'run-generation',
    SAFETY_INCIDENTS: '/admin/safety/incidents',
    SAFETY_INCIDENT_BY_ID: ':incidentId',
    PAYMENTS: '/admin/payments',
    PAYMENT_SUMMARY: 'summary',
    PAYMENT_BY_ID: ':paymentId',
    PROCESS_PAYMENT_REFUND: ':paymentId/refund',
  },
} as const;
