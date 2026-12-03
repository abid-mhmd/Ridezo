import { Logger } from '@nestjs/common';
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

import { JwtTokenService } from '../security/jwt-token.service';
import {
  REALTIME_EVENTS,
  RealtimeRooms,
  type RealtimeRoomType,
} from './realtime.constants';
import type { RoomAuthorizer } from './realtime.port';
import { resolveHttpAuthRuntimeConfig } from '@aws-sdk/client-s3/dist-types/auth/httpAuthExtensionConfiguration';
import { AccessTokenPayload } from '../../modules/auth/presentation/guards/jwt-auth.guard';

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

  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly onlineUsers = new Map<string, Set<string>>();
  private readonly roomAuthorizers = new Map<
    RealtimeRoomType,
    RoomAuthorizer
  >();

  constructor(private readonly jwtTokenService: JwtTokenService) {}

  registerRoomAuthorizer(
    type: RealtimeRoomType,
    authorizer: RoomAuthorizer,
  ): void {
    this.roomAuthorizers.set(type, authorizer);
  }
  isUserOnline(userId: string): boolean {
    const sockets = this.onlineUsers.get(userId);
    return Boolean(sockets && sockets?.size > 0);
  }
  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Socket ${client.id} rejected: missing access token`);
        client.disconnect(true);
        return;
      }
      const payload =
        await this.jwtTokenService.verifyAccessToken<AccessTokenPayload>(token);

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
      const existingSockets = this.onlineUsers.get(userId) ?? new Set<string>();
      const wasOffline = existingSockets.size === 0;
      existingSockets.add(client.id);
      this.onlineUsers.set(userId, existingSockets);
      if (wasOffline) {
        this.server.emit(REALTIME_EVENTS.USER_ONLINE, { userId });
      }
      this.logger.debug(`Socket connected: ${client.id} (user: ${userId})`);
    } catch {
      this.logger.warn(
        `Socket ${client.id} rejected: invalid or expired token`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    const userId = client.data.user?.userId;
    if (!userId) return;
    const userSockets = this.onlineUsers.get(userId);
    if (!userSockets) return;
    userSockets.delete(client.id);
    if (userSockets.size === 0) {
      this.onlineUsers.delete(userId);
      this.server.emit(REALTIME_EVENTS.USER_OFFLINE, { userId });
    }
    this.logger.debug(`Socket disconnected: ${client.id} (user: ${userId})`);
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

    const authorizer = this.roomAuthorizers.get(payload.type);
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

    const roomName = this.resolveRoomName(payload.type, payload.id);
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

    const roomName = this.resolveRoomName(payload.type, payload.id);
    await client.leave(roomName);
    return { ok: true };
  }

  @SubscribeMessage(REALTIME_EVENTS.TYPING_START)
  handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingPayload,
  ): void {
    this.broadcastTyping(client, payload?.conversationId, true);
  }

  @SubscribeMessage(REALTIME_EVENTS.TYPING_STOP)
  handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingPayload,
  ): void {
    this.broadcastTyping(client, payload?.conversationId, false);
  }

  private broadcastTyping(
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
  private resolveRoomName(type: RealtimeRoomType, id: string): string {
    return type === 'conversation'
      ? RealtimeRooms.conversation(id)
      : RealtimeRooms.ride(id);
  }

  private extractToken(client: Socket): string | null {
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
