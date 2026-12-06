import { createContext, useContext } from 'react';
import type { Socket } from 'socket.io-client';

import type { RealtimeRoomType } from '../common/constants/realtime.constants';

export interface RealtimeContextValue {
  socket: Socket | null;
  isConnected: boolean;
  unreadNotificationCount: number;
  unreadMessageCount: number;
  setUnreadNotificationCount: (count: number) => void;
  setUnreadMessageCount: (count: number) => void;
  isUserOnline: (userId: string) => boolean;
  joinRoom: (type: RealtimeRoomType, id: string) => Promise<boolean>;
  leaveRoom: (type: RealtimeRoomType, id: string) => void;
  emitTyping: (conversationId: string, isTyping: boolean) => void;
  refreshUnreadCounts: () => Promise<void>;
  reconnectRealtime: (token?: string) => void;
  disconnectRealtime: () => void;
}

export const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function useRealtime(): RealtimeContextValue {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error('useRealtime must be used inside a RealtimeProvider.');
  }
  return ctx;
}
