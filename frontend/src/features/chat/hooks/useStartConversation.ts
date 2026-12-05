import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrGetConversation } from '../api/chat.api';

interface StartConversationParams {
  rideId: string;
  participantId?: string;
  key?: string;
}

export function useStartConversation() {
  const navigate = useNavigate();
  const [openingKey, setOpeningKey] = useState<string | null>(null);
  const [chatError, setChatError] = useState('');

  const startConversation = async ({
    rideId,
    participantId,
    key,
  }: StartConversationParams) => {
    const targetKey = key ?? participantId ?? rideId;
    if (openingKey) return;

    try {
      setOpeningKey(targetKey);
      setChatError('');

      const res = await createOrGetConversation({
        rideId,
        ...(participantId ? { participantId } : {}),
      });

      const conversationId = res.data.conversation.id;
      navigate(`/messages?conversationId=${conversationId}`);
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Unable to open conversation. Please try again.',
      );
    } finally {
      setOpeningKey(null);
    }
  };

  return {
    startConversation,
    openingKey,
    chatError,
  };
}
