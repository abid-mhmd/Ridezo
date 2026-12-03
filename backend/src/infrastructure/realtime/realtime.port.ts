export const REALTIME_EMITTER = Symbol('REALTIME_EMITTER');

export type RoomAuthorizer = (
  userId: string,
  resourceId: string,
) => Promise<boolean>;

export interface IRealtimeEmitter {
  emitToUser<T>(userId: string, event: string, payload: T): void;
  emitToConversation<T>(
    conversationId: string,
    event: string,
    payload: T,
  ): void;
  emitToRide<T>(rideId: string, event: string, payload: T): void;
  isUserOnline(userId: string): boolean;
}
