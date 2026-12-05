import type { ConversationStatus } from '../../domain/enums/chat.enums';

export interface ConversationResponseDto {
  id: string;
  rideId: string;
  driverId: string;
  passengerId: string;
  participants: string[];
  status: ConversationStatus;
  lastMessageText: string | null;
  lastMessageAt: string | null;
  lastMessageSenderId: string | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}
