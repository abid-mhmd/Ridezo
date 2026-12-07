import { Inject, Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import {
  TOKEN_SERVICE,
  type ITokenService,
} from '../../modules/auth/application/ports/token.service';
import {
  REALTIME_EVENTS,
  RealtimeRooms,
  type RealtimeRoomType,
} from './realtime.constants';
import type {
  RoomAuthorizer,
  RideLocationHandler,
  RideLocationPayload,
} from './realtime.port';

interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
}

interface AuthenticatedSocket extends Socket {
  data: {
    user?: {
      userId: string;
      email: string;
      role: string;
    };
  };
}

interface RoomActionPayload {
  type: RealtimeRoomType;
  id: string;
}

interface TypingPayload {
  conversationId: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly _logger = new Logger(RealtimeGateway.name);
  private readonly _onlineUsers = new Map<string, Set<string>>();
  private readonly _roomAuthorizers = new Map<
    RealtimeRoomType,
    RoomAuthorizer
  >();
  private _rideLocationHandler: RideLocationHandler | null = null;

  constructor(
    @Inject(TOKEN_SERVICE)
    private readonly _tokenService: ITokenService,
  ) {}
  registerRoomAuthorizer(
    type: RealtimeRoomType,
    authorizer: RoomAuthorizer,
  ): void {
    this._roomAuthorizers.set(type, authorizer);
  }
  registerRideLocationHandler(handler: RideLocationHandler): void {
    this._rideLocationHandler = handler;
  }

  isUserOnline(userId: string): boolean {
    const sockets = this._onlineUsers.get(userId);
    return Boolean(sockets && sockets.size > 0);
  }

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      const token = this._extractToken(client);
      if (!token) {
        this._logger.warn(`Socket ${client.id} rejected: missing access token`);
        client.disconnect(true);
        return;
      }

      const payload =
        await this._tokenService.verifyAccessToken<AccessTokenPayload>(token);

      if (!payload?.sub) {
        client.disconnect(true);
        return;
      }

      const userId = payload.sub;
      client.data.user = {
        userId,
        email: payload.email,
        role: payload.role,
      };

      await client.join(RealtimeRooms.user(userId));

      const existingSockets =
        this._onlineUsers.get(userId) ?? new Set<string>();
      const wasOffline = existingSockets.size === 0;
      existingSockets.add(client.id);
      this._onlineUsers.set(userId, existingSockets);

      if (wasOffline) {
        this.server.emit(REALTIME_EVENTS.USER_ONLINE, { userId });
      }

      this._logger.debug(`Socket connected: ${client.id} (user: ${userId})`);
    } catch {
      this._logger.warn(
        `Socket ${client.id} rejected: invalid or expired token`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    const userId = client.data.user?.userId;
    if (!userId) return;

    const userSockets = this._onlineUsers.get(userId);
    if (!userSockets) return;

    userSockets.delete(client.id);

    if (userSockets.size === 0) {
      this._onlineUsers.delete(userId);
      this.server.emit(REALTIME_EVENTS.USER_OFFLINE, { userId });
    }

    this._logger.debug(`Socket disconnected: ${client.id} (user: ${userId})`);
  }

  @SubscribeMessage(REALTIME_EVENTS.ROOM_JOIN)
  async handleJoinRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: RoomActionPayload,
  ): Promise<{ ok: boolean; error?: string }> {
    const userId = client.data.user?.userId;
    if (!userId || !payload?.type || !payload?.id) {
      return { ok: false, error: 'Invalid room join request.' };
    }

    const authorizer = this._roomAuthorizers.get(payload.type);
    if (!authorizer) {
      return { ok: false, error: `Unsupported room type: ${payload.type}` };
    }

    const isAllowed = await authorizer(userId, payload.id);
    if (!isAllowed) {
      return {
        ok: false,
        error: 'Forbidden: you do not have access to this room.',
      };
    }

    const roomName = this._resolveRoomName(payload.type, payload.id);
    await client.join(roomName);
    return { ok: true };
  }

  @SubscribeMessage(REALTIME_EVENTS.ROOM_LEAVE)
  async handleLeaveRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: RoomActionPayload,
  ): Promise<{ ok: boolean }> {
    if (!payload?.type || !payload?.id) {
      return { ok: false };
    }

    const roomName = this._resolveRoomName(payload.type, payload.id);
    await client.leave(roomName);
    return { ok: true };
  }

  @SubscribeMessage(REALTIME_EVENTS.TYPING_START)
  handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingPayload,
  ): void {
    this._broadcastTyping(client, payload?.conversationId, true);
  }

  @SubscribeMessage(REALTIME_EVENTS.TYPING_STOP)
  handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingPayload,
  ): void {
    this._broadcastTyping(client, payload?.conversationId, false);
  }

  @SubscribeMessage(REALTIME_EVENTS.RIDE_LOCATION_UPDATE)
  async handleRideLocationUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: RideLocationPayload,
  ): Promise<{ ok: boolean; error?: string }> {
    const userId = client.data.user?.userId;
    if (
      !userId ||
      !payload?.rideId ||
      typeof payload.lat !== 'number' ||
      typeof payload.lng !== 'number' ||
      Number.isNaN(payload.lat) ||
      Number.isNaN(payload.lng) ||
      payload.lat < -90 ||
      payload.lat > 90 ||
      payload.lng < -180 ||
      payload.lng > 180
    ) {
      return { ok: false, error: 'Invalid location update payload.' };
    }

    if (!this._rideLocationHandler) {
      return { ok: false, error: 'Live location tracking is not enabled.' };
    }

    return this._rideLocationHandler(userId, payload);
  }

  private _broadcastTyping(
    client: AuthenticatedSocket,
    conversationId: string | undefined,
    isTyping: boolean,
  ): void {
    const userId = client.data.user?.userId;
    if (!userId || !conversationId) return;

    const roomName = RealtimeRooms.conversation(conversationId);
    if (!client.rooms.has(roomName)) return;

    client.to(roomName).emit(REALTIME_EVENTS.TYPING_UPDATE, {
      conversationId,
      userId,
      isTyping,
    });
  }

  private _resolveRoomName(type: RealtimeRoomType, id: string): string {
    return type === 'conversation'
      ? RealtimeRooms.conversation(id)
      : RealtimeRooms.ride(id);
  }

  private _extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.replace(/^Bearer\s+/i, '').trim();
    }

    const authHeader = client.handshake.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }

    return null;
  }
}
