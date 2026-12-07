export const REALTIME_EVENTS = {
  // Chat events
  MESSAGE_NEW: 'message:new',
  CONVERSATION_UPDATED: 'conversation:updated',
  MESSAGES_READ: 'messages:read',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  TYPING_UPDATE: 'typing:update',

  // Notification events
  NOTIFICATION_NEW: 'notification:new',
  NOTIFICATION_UNREAD_COUNT: 'notification:unread_count',

  // Room management events (Client -> Server)
  ROOM_JOIN: 'room:join',
  ROOM_LEAVE: 'room:leave',

  // Presence events
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',

  // Active Trip / Live Tracking events
  RIDE_LOCATION_UPDATE: 'ride:location_update',
  RIDE_STATUS_UPDATE: 'ride:status_update',
} as const;

export type RealtimeRoomType = 'conversation' | 'ride';

export const RealtimeRooms = {
  user: (userId: string) => `user:${userId}`,
  conversation: (conversationId: string) => `conversation:${conversationId}`,
  ride: (rideId: string) => `ride:${rideId}`,
} as const;

export const REALTIME_REDIS_KEYS = {
  rideLocation: (rideId: string) => `ride:location:${rideId}`,
} as const;
