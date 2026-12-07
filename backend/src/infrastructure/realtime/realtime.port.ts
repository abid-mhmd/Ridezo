export const REALTIME_EMITTER = Symbol('REALTIME_EMITTER');

export type RoomAuthorizer = (
  userId: string,
  resourceId: string,
) => Promise<boolean>;

export interface RideLocationPayload {
  rideId: string;
  lat: number;
  lng: number;
  speedKmh?: number | null;
  heading?: number | null;
  accuracy?: number | null;
  updatedAt?: string;
}

export type RideLocationHandler = (
  userId: string,
  payload: RideLocationPayload,
) => Promise<{ ok: boolean; error?: string }>;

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
