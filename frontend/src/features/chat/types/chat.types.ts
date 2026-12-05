export type ConversationStatus = 'active' | 'archived';
export type MessageType = 'text' | 'system';
export type ConversationFilter = 'all' | 'unread' | 'upcoming' | 'past';

export interface ConversationParticipant {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhoto: string | null;
  phone: string;
  role: 'driver' | 'passenger';
}

export interface ConversationRideSummary {
  id: string;
  originName: string;
  destinationName: string;
  departureTime: string | null;
}
export interface ConversationItem {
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
  otherParticipant?: ConversationParticipant | null;
  ride?: ConversationRideSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageReadReceipt {
  userId: string;
  readAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  rideId: string;
  senderId: string;
  type: MessageType;
  content: string;
  readBy: MessageReadReceipt[];
  createdAt: string;
}

export interface CreateConversationResponse {
  success: boolean;
  message: string;
  data: {
    conversation: ConversationItem;
  };
}

export interface ListConversationsResponse {
  success: boolean;
  message: string;
  data: {
    conversations: ConversationItem[];
    totalUnread: number;
  };
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ListMessagesResponse {
  success: boolean;
  message: string;
  data: {
    messages: ChatMessage[];
  };
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SendMessageResponse {
  success: boolean;
  message: string;
  data: {
    message: ChatMessage;
  };
}

export interface MarkConversationReadResponse {
  success: boolean;
  message: string;
  data: {
    conversationId: string;
    markedMessagesCount: number;
    totalUnread: number;
  };
}
