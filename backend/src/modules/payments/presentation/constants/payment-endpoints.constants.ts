export const PAYMENT_ENDPOINTS = {
  BASE: 'payments',
  CREATE_ORDER: 'orders',
  VERIFY: 'verify',
  MY_PAYMENTS: 'my',
  BY_BOOKING: 'booking/:bookingId',
  REQUEST_REFUND: ':paymentId/refund-request',
} as const;
