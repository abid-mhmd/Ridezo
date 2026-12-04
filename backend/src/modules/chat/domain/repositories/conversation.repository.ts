import type { ConversationEntity } from '../entities/conversation.entity';

export const CONVERSATION_REPOSITORY = Symbol('CONVERSATION_REPOSITORY');

export interface CreateConversationData {
  rideId: string;
  driverId: string;
  passengerId: string;
}

export interface FindUserConversationsParams {
  userId: string;
  unreadOnly?: boolean;
  page: number;
  limit: number;
}

export interface PaginatedConversationsResult {
  items: ConversationEntity[];
  total: number;
}

export interface UpdateLastMessageParams {
  conversationId: string;
  senderId: string;
  recipientId: string;
  lastMessageText: string;
  lastMessageAt: Date;
}

export interface IConversationRepository {
  findById(id: string): Promise<ConversationEntity | null>;
  findByRideAndParticipants(
    rideId: string,
    driverId: string,
    passengerId: string,
  ): Promise<ConversationEntity | null>;
  create(data: CreateConversationData): Promise<ConversationEntity>;
  findByUser(
    params: FindUserConversationsParams,
  ): Promise<PaginatedConversationsResult>;
  updateLastMessage(
    params: UpdateLastMessageParams,
  ): Promise<ConversationEntity | null>;
  resetUnreadCount(
    conversationId: string,
    userId: string,
  ): Promise<ConversationEntity | null>;
  countTotalUnreadForUser(userId: string): Promise<number>;
  isParticipant(conversationId: string, userId: string): Promise<boolean>;
}
