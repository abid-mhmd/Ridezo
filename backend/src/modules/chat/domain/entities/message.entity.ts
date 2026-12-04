import type { MessageType } from '../enums/chat.enums';

export interface MessageReadReceipt {
  readonly userId: string;
  readonly readAt: Date;
}

export interface MessageEntity {
  readonly id: string;
  readonly conversationId: string;
  readonly rideId: string;
  readonly senderId: string;
  readonly type: MessageType;
  readonly content: string;
  readonly readBy: MessageReadReceipt[];
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
