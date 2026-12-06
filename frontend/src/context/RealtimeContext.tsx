import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';

import { apiRequest, getAccessToken } from '../api/http';
import { API_ENDPOINTS } from '../common/constants/api_endpoints';
import {
  REALTIME_EVENTS,
  type RealtimeRoomType,
} from '../common/constants/realtime.constants';
import { RealtimeContext, type RealtimeContextValue } from './realtime-context';

interface RoomAckResponse {
  ok: boolean;
  error?: string;
}

interface UnreadCountApiResponse {
  success: boolean;
  data?: {
    unreadCount?: number;
  };
}

interface ConversationsUnreadApiResponse {
  success: boolean;
  data?: {
    totalUnread?: number;
  };
}

interface RealtimeProviderProps {
  accessToken: string | null;
  children: ReactNode;
}

const resolveSocketUrl = (): string => {
  const explicitUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (explicitUrl?.trim()) {
    return explicitUrl.trim();
  }

  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl?.trim()) {
    return apiUrl.replace(/\/api\/?$/, '');
  }

  return 'http://localhost:3000';
};

export function RealtimeProvider({
  accessToken,
  children,
}: RealtimeProviderProps) {
  const socketRef = useRef<Socket | null>(null);

  const [socketInstance, setSocketInstance] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(() => new Set());

  const refreshUnreadCounts = useCallback(async () => {
    if (!getAccessToken()) return;

    try {
      const [notifRes, chatRes] = await Promise.all([
        apiRequest<UnreadCountApiResponse>(
          API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT,
        ),
        apiRequest<ConversationsUnreadApiResponse>(
          `${API_ENDPOINTS.CHAT.CONVERSATIONS}?page=1&limit=1`,
        ),
      ]);

      const notifCount = notifRes.data?.unreadCount;
      if (typeof notifCount === 'number') {
        setUnreadNotificationCount(notifCount);
      }

      const msgCount = chatRes.data?.totalUnread;
      if (typeof msgCount === 'number') {
        setUnreadMessageCount(msgCount);
      }
    } catch {
      // Ignore if unauthenticated or while session is refreshing
    }
  }, []);

  const disconnectRealtime = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setSocketInstance(null);
    setIsConnected(false);
    setUnreadNotificationCount(0);
    setUnreadMessageCount(0);
    setOnlineUsers(new Set());
  }, []);

  const connectWithToken = useCallback(
    (token: string) => {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
      }

      const socket = io(resolveSocketUrl(), {
        auth: { token },
        transports: ['websocket', 'polling'],
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1500,
      });

      socket.on('connect', () => {
        setSocketInstance(socket);
        setIsConnected(true);
        void refreshUnreadCounts();
      });

      socket.on('disconnect', () => {
        setIsConnected(false);
      });

      socket.on(
        REALTIME_EVENTS.NOTIFICATION_UNREAD_COUNT,
        (payload: { unreadCount?: number }) => {
          if (typeof payload?.unreadCount === 'number') {
            setUnreadNotificationCount(payload.unreadCount);
          }
        },
      );

      socket.on(REALTIME_EVENTS.CONVERSATION_UPDATED, () => {
        void refreshUnreadCounts();
      });

      socket.on(REALTIME_EVENTS.USER_ONLINE, (payload: { userId?: string }) => {
        if (!payload?.userId) return;
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          next.add(payload.userId!);
          return next;
        });
      });

      socket.on(
        REALTIME_EVENTS.USER_OFFLINE,
        (payload: { userId?: string }) => {
          if (!payload?.userId) return;
          setOnlineUsers((prev) => {
            const next = new Set(prev);
            next.delete(payload.userId!);
            return next;
          });
        },
      );

      socketRef.current = socket;
    },
    [refreshUnreadCounts],
  );

  const reconnectRealtime = useCallback(
    (explicitToken?: string) => {
      const token = explicitToken ?? getAccessToken();
      if (!token) {
        disconnectRealtime();
        return;
      }
      connectWithToken(token);
    },
    [connectWithToken, disconnectRealtime],
  );

  useEffect(() => {
    if (!accessToken) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    connectWithToken(accessToken);

    const handleSessionExpired = () => {
      disconnectRealtime();
    };

    window.addEventListener('ridezo:session-expired', handleSessionExpired);

    return () => {
      window.removeEventListener(
        'ridezo:session-expired',
        handleSessionExpired,
      );
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [accessToken, connectWithToken, disconnectRealtime]);

  const joinRoom = useCallback(
    (type: RealtimeRoomType, id: string): Promise<boolean> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket || !socket.connected) {
          resolve(false);
          return;
        }

        socket.emit(
          REALTIME_EVENTS.ROOM_JOIN,
          { type, id },
          (ack?: RoomAckResponse) => {
            resolve(Boolean(ack?.ok));
          },
        );
      });
    },
    [],
  );

  const leaveRoom = useCallback((type: RealtimeRoomType, id: string) => {
    socketRef.current?.emit(REALTIME_EVENTS.ROOM_LEAVE, { type, id });
  }, []);

  const emitTyping = useCallback(
    (conversationId: string, isTyping: boolean) => {
      const event = isTyping
        ? REALTIME_EVENTS.TYPING_START
        : REALTIME_EVENTS.TYPING_STOP;
      socketRef.current?.emit(event, { conversationId });
    },
    [],
  );

  const isUserOnline = useCallback(
    (userId: string) => onlineUsers.has(userId),
    [onlineUsers],
  );

  const value = useMemo<RealtimeContextValue>(
    () => ({
      socket: socketInstance,
      isConnected,
      unreadNotificationCount,
      unreadMessageCount,
      setUnreadNotificationCount,
      setUnreadMessageCount,
      isUserOnline,
      joinRoom,
      leaveRoom,
      emitTyping,
      refreshUnreadCounts,
      reconnectRealtime,
      disconnectRealtime,
    }),
    [
      socketInstance,
      isConnected,
      unreadNotificationCount,
      unreadMessageCount,
      isUserOnline,
      joinRoom,
      leaveRoom,
      emitTyping,
      refreshUnreadCounts,
      reconnectRealtime,
      disconnectRealtime,
    ],
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}
