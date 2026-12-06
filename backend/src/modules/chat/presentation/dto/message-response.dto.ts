import type { MessageType } from '../../domain/enums/chat.enums';

export interface MessageReadReceiptResponseDto {
  userId: string;
  readAt: string;
}

export interface MessageResponseDto {
  id: string;
  conversationId: string;
  rideId: string;
  senderId: string;
  type: MessageType;
  content: string;
  readBy: MessageReadReceiptResponseDto[];
  createdAt: string;
}
