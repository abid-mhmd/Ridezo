export const RIDE_ENDPOINTS = {
  ROOT: 'rides',
  MY_RIDES: 'rides/my-rides',
  BY_ID: 'rides/:rideId',
  CANCEL: 'rides/:rideId/cancel',
  SEARCH: 'rides/search',
  START: 'rides/:rideId/start',
  COMPLETE: 'rides/:rideId/complete',
  ACTIVE: 'rides/:rideId/active',
} as const;
