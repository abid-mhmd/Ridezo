import type { ConversationStatus } from '../../domain/enums/chat.enums';

export interface ConversationParticipantResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  profilePhoto: string | null;
  role: 'driver' | 'passenger';
}

export interface ConversationRideResponseDto {
  id: string;
  originName: string;
  destinationName: string;
  departureTime: string | null;
}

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
  otherParticipant: ConversationParticipantResponseDto | null;
  ride: ConversationRideResponseDto | null;
  createdAt: string;
  updatedAt: string;
}
