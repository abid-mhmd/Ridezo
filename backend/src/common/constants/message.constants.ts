export const API_MESSAGES = {
  AUTH: {
    REGISTRATION_SUCCESS: 'Registration successful.',
    LOGIN_SUCCESS: 'Login successful.',
    LOGOUT_SUCCESS: 'Logged out successfully.',
    INVALID_CREDENTIALS: 'Invalid email or password.',
    AUTHENTICATION_REQUIRED: 'Authentication required.',
    SESSION_EXPIRED: 'Session expired. Please log in again.',
    EMAIL_VERIFIED: 'Email verified successfully.',
    PASSWORD_RESET_SUCCESS: 'Password reset successful. Please login again.',
    PASSWORD_RESET_OTP_SUCCESS: 'Password reset OTP verified successfully.',
    REFRESH_TOKEN_EXPIRED: 'Refresh token is invalid or expired.',
    REFRESH_SUCCESS: 'Session refreshed successfully.',
    INVALID_OTP: 'Invalid or expired password-reset OTP.',
  },

  ADMIN: {
    LOGIN_SUCCESS: 'Admin login successful.',
    LOGOUT_SUCCESS: 'Admin logged out successfully.',
    SESSION_EXPIRED: 'Admin session expired. Please log in again.',
    INVALID_REFRESH_TOKEN: 'Invalid admin refresh token.',
    SESSION_INVALID: 'Admin session is no longer valid.',
    USER_RETRIEVED_SUCCESS: 'Users retrieved successfully.',
    USER_ACCOUNT_STATUS: 'User account status updated successfully.',
    USER_IDENTITY_REVIEWED: 'User identity verification reviewed successfully.',
    INVALID_USER_ID: 'Invalid user ID.',
    RIDES_RETRIEVED_SUCCESS: 'Rides retrieved successfully.',
    RIDE_RETRIEVED_SUCCESS: 'Ride details retrieved successfully.',
    RIDE_CANCELLED_SUCCESS: 'Ride cancelled successfully.',
    BOOKINGS_RETRIEVED_SUCCESS: 'Bookings retrieved successfully.',
    VEHICLES_RETRIEVED_SUCCESS: 'Vehicles retrieved successfully.',
    VEHICLE_RETRIEVED_SUCCESS: 'Vehicle details retrieved successfully.',
    VEHICLE_DOCUMENT_REVIEWED_SUCCESS:
      'Vehicle document reviewed successfully.',
    VEHICLE_STATUS_UPDATED_SUCCESS:
      'Vehicle verification status updated successfully.',
    RECURRING_RIDES_RETRIEVED_SUCCESS:
      'Recurring ride schedules retrieved successfully.',
    RECURRING_RIDE_RETRIEVED_SUCCESS:
      'Recurring ride schedule details retrieved successfully.',
    RECURRING_RIDE_STATUS_UPDATED_SUCCESS:
      'Recurring ride schedule status updated successfully.',
    RECURRING_GENERATION_TRIGGERED_SUCCESS:
      'Recurring ride generation cycle completed.',
    SAFETY_INCIDENTS_RETRIEVED_SUCCESS:
      'Admin safety incidents retrieved successfully.',
    SAFETY_INCIDENT_RETRIEVED_SUCCESS:
      'Safety incident details retrieved successfully.',
    SAFETY_INCIDENT_UPDATED_SUCCESS: 'Safety incident updated successfully.',
    PAYMENTS_RETRIEVED_SUCCESS: 'Admin payments retrieved successfully.',
    PAYMENT_SUMMARY_RETRIEVED_SUCCESS:
      'Admin payment summary retrieved successfully.',
    PAYMENT_RETRIEVED_SUCCESS: 'Payment details retrieved successfully.',
    PAYMENT_REFUND_PROCESSED_SUCCESS:
      'Payment refund decision processed successfully.',
  },

  USERS: {
    NOT_FOUND: 'User not found.',
    PROFILE_UPDATED: 'Profile updated successfully.',
    PHOTO_REMOVED: 'Profile photo removed successfully.',
    INVALID_PHOTO_TYPE: 'Only JPEG, PNG, and WebP images are allowed.',
    PROFILE_PHOTO_REQUIRED: 'Profile photo is required.',
    USER_RETRIEVED_SUCCESS: 'User details retrieved successfully.',
    OTP_SENT: 'If the request is eligible, a verification code will be sent.',
    IDENTITY_VERIFICATION_SUBMITTED:
      'Identity verification submitted successfully.',
    IDENTITY_DOCUMENT_REQUIRED: 'Identity document image is required.',
  },

  COMMON: {
    INTERNAL_SERVER_ERROR: 'Internal server error.',
  },
} as const;
