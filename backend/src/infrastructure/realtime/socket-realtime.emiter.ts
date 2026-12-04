import { Injectable } from '@nestjs/common';

import { RealtimeRooms } from './realtime.constants';
import { RealtimeGateway } from './realtime.gateway';
import type { IRealtimeEmitter } from './realtime.port';
import { string } from 'joi';

@Injectable()
export class SocketRealtimeEmitter implements IRealtimeEmitter {
  constructor(private readonly _realtimeGateway: RealtimeGateway) {}

  emitToUser<T>(userId: string, event: string, payload: T): void {
    this._realtimeGateway.server
      ?.to(RealtimeRooms.user(userId))
      .emit(event, payload);
  }
  emitToConversation<T>(
    conversationId: string,
    event: string,
    payload: T,
  ): void {
    this._realtimeGateway.server
      ?.to(RealtimeRooms.conversation(conversationId))
      .emit(event, payload);
  }

  emitToRide<T>(rideId: string, event: string, payload: T): void {
    this._realtimeGateway.server
      ?.to(RealtimeRooms.ride(rideId))
      .emit(event, payload);
  }

  isUserOnline(userId: string): boolean {
    return this._realtimeGateway.isUserOnline(userId);
  }
}
