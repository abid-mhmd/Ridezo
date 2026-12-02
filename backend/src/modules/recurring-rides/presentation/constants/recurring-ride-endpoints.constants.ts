export const RECURRING_RIDE_ENDPOINTS = {
  ROOT: 'recurring-rides',
  MY_TEMPLATES: 'my-templates',
  MY_SUBSCRIPTIONS: 'my-subscriptions',
  BY_ID: ':id',
  STATUS: ':id/status',
  SUBSCRIPTIONS: ':id/subscriptions',
  RESPOND_SUBSCRIPTION: 'subscriptions/:subId/respond',
  CANCEL_SUBSCRIPTION: 'subscriptions/:subId/cancel',
} as const;
