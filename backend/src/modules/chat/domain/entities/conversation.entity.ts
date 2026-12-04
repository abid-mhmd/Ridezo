import type { ConversationStatus } from '../enums/chat.enums';

export interface ConversationEntity {
  readonly id: string;
  readonly rideId: string;
  readonly driverId: string;
  readonly passengerId: string;
  readonly participants: string[];
  readonly status: ConversationStatus;
  readonly lastMessageText: string | null;
  readonly lastMessageAt: Date | null;
  readonly lastMessageSenderId: string | null;
  readonly unreadCounts: Record<string, number>;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
