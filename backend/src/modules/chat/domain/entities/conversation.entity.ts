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
  readonly driver?: ConversationUserSummary | null;
  readonly passenger?: ConversationUserSummary | null;
  readonly ride?: ConversationRideSummary | null;
  readonly unreadCounts: Record<string, number>;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ConversationUserSummary {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly phone: string;
  readonly profilePhoto?: string | null;
}

export interface ConversationRideSummary {
  readonly id: string;
  readonly originName: string;
  readonly destinationName: string;
  readonly departureTime?: Date | null;
}
