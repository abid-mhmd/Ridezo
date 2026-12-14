export const REVIEW_ENDPOINTS = {
  ROOT: 'reviews',
  ME: 'me',
  BY_BOOKING: 'booking/:bookingId',
  BY_USER: 'user/:userId',
} as const;

export const REVIEW_MESSAGES = {
  CREATED: 'Review submitted successfully.',
  LISTED: 'Reviews retrieved successfully.',
  BOOKING_REVIEWS_RETRIEVED: 'Booking reviews retrieved successfully.',
} as const;
