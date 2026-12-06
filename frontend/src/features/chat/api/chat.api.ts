import { apiRequest } from '../../../api/http';
import { API_ENDPOINTS } from '../../../common/constants/api_endpoints';
import type {
  ConversationFilter,
  CreateConversationResponse,
  ListConversationsResponse,
  ListMessagesResponse,
  MarkConversationReadResponse,
  SendMessageResponse,
} from '../types/chat.types';

export async function createOrGetConversation(payload: {
  rideId: string;
  participantId?: string;
}): Promise<CreateConversationResponse> {
  return apiRequest<CreateConversationResponse>(
    API_ENDPOINTS.CHAT.CONVERSATIONS,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function getConversations(params?: {
  filter?: ConversationFilter;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<ListConversationsResponse> {
  const searchParams = new URLSearchParams();

  if (params?.filter) {
    searchParams.set('filter', params.filter);
  }
  if (params?.search?.trim()) {
    searchParams.set('search', params.search.trim());
  }
  searchParams.set('page', String(params?.page ?? 1));
  searchParams.set('limit', String(params?.limit ?? 20));

  return apiRequest<ListConversationsResponse>(
    `${API_ENDPOINTS.CHAT.CONVERSATIONS}?${searchParams.toString()}`,
  );
}

export async function getConversationMessages(
  conversationId: string,
  params?: { page?: number; limit?: number },
): Promise<ListMessagesResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set('page', String(params?.page ?? 1));
  searchParams.set('limit', String(params?.limit ?? 30));

  return apiRequest<ListMessagesResponse>(
    `${API_ENDPOINTS.CHAT.CONVERSATION_MESSAGES(conversationId)}?${searchParams.toString()}`,
  );
}

export async function sendMessage(
  conversationId: string,
  content: string,
): Promise<SendMessageResponse> {
  return apiRequest<SendMessageResponse>(
    API_ENDPOINTS.CHAT.CONVERSATION_MESSAGES(conversationId),
    {
      method: 'POST',
      body: JSON.stringify({ content }),
    },
  );
}

export async function markConversationRead(
  conversationId: string,
): Promise<MarkConversationReadResponse> {
  return apiRequest<MarkConversationReadResponse>(
    API_ENDPOINTS.CHAT.MARK_READ(conversationId),
    { method: 'PATCH' },
  );
}
