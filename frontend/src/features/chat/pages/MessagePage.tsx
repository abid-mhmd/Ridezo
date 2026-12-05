import { MessageSquare } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAccessToken } from '../../../api/http';
import { REALTIME_EVENTS } from '../../../common/constants/realtime.constants';
import LoadingState from '../../../components/LoadingState';
import { useRealtime } from '../../../context/realtime-context';
import {
  getConversationMessages,
  getConversations,
  markConversationRead,
  sendMessage,
} from '../api/chat.api';
import { ChatWindow } from '../components/ChatWindow';
import { ConversationSidebar } from '../components/ConversationSidebar';
import type {
  ChatMessage,
  ConversationFilter,
  ConversationItem,
} from '../types/chat.types';

function getCurrentUserIdFromToken(): string {
  const token = getAccessToken();
  if (!token) return '';
  try {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) return '';
    const decoded = JSON.parse(atob(payloadSegment)) as { sub?: string };
    return decoded.sub ?? '';
  } catch {
    return '';
  }
}

export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    socket,
    isConnected,
    isUserOnline,
    joinRoom,
    leaveRoom,
    emitTyping,
    setUnreadMessageCount,
  } = useRealtime();

  const currentUserId = useMemo(() => getCurrentUserIdFromToken(), []);
  const urlConversationId = searchParams.get('conversationId');

  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [search, setSearch] = useState('');
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(urlConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Load conversation list
  useEffect(() => {
    let isCancelled = false;

    const loadConversations = async () => {
      try {
        const res = await getConversations({ filter, page: 1, limit: 30 });
        if (isCancelled) return;

        setConversations(res.data.conversations);
        setTotalUnread(res.data.totalUnread);
        setUnreadMessageCount(res.data.totalUnread);
        setError(null);

        if (
          !activeConversationId &&
          !urlConversationId &&
          res.data.conversations.length > 0
        ) {
          setActiveConversationId(res.data.conversations[0].id);
        }
      } catch (err) {
        if (isCancelled) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load conversations.',
        );
      } finally {
        if (!isCancelled) {
          setIsLoadingList(false);
        }
      }
    };

    void loadConversations();

    return () => {
      isCancelled = true;
    };
  }, [filter, activeConversationId, urlConversationId, setUnreadMessageCount]);

  // Load message history & mark read when active conversation changes
  useEffect(() => {
    if (!activeConversationId) return;

    let isCancelled = false;

    const loadThread = async () => {
      try {
        const res = await getConversationMessages(activeConversationId, {
          page: 1,
          limit: 50,
        });
        if (isCancelled) return;
        setMessages(res.data.messages);

        const readRes = await markConversationRead(activeConversationId);
        if (isCancelled) return;

        setTotalUnread(readRes.data.totalUnread);
        setUnreadMessageCount(readRes.data.totalUnread);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConversationId ? { ...c, unreadCount: 0 } : c,
          ),
        );
      } finally {
        if (!isCancelled) {
          setIsLoadingMessages(false);
        }
      }
    };

    void loadThread();

    return () => {
      isCancelled = true;
    };
  }, [activeConversationId, setUnreadMessageCount]);

  // 3. Join/Leave Socket.IO conversation room whenever connected & activeConversationId is ready
  useEffect(() => {
    if (!activeConversationId || !isConnected) return;

    void joinRoom('conversation', activeConversationId);

    return () => {
      leaveRoom('conversation', activeConversationId);
    };
  }, [activeConversationId, isConnected, joinRoom, leaveRoom]);

  // Real-time Socket.IO listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (incoming: ChatMessage) => {
      // Clear typing indicator immediately when a message arrives
      setTypingUsers((prev) => ({
        ...prev,
        [incoming.conversationId]: false,
      }));

      if (incoming.conversationId === activeConversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });

        if (incoming.senderId !== currentUserId) {
          void markConversationRead(incoming.conversationId).then((res) => {
            setTotalUnread(res.data.totalUnread);
            setUnreadMessageCount(res.data.totalUnread);
            setConversations((prev) =>
              prev.map((c) =>
                c.id === incoming.conversationId ? { ...c, unreadCount: 0 } : c,
              ),
            );
          });
        }
      }
    };

    const handleMessagesRead = (payload: {
      conversationId: string;
      readerId: string;
      readAt: string;
    }) => {
      if (payload.conversationId !== activeConversationId) return;

      setMessages((prev) =>
        prev.map((msg) => {
          const alreadyRead = msg.readBy.some(
            (r) => r.userId === payload.readerId,
          );
          if (alreadyRead) return msg;
          return {
            ...msg,
            readBy: [
              ...msg.readBy,
              { userId: payload.readerId, readAt: payload.readAt },
            ],
          };
        }),
      );
    };

    const handleTypingUpdate = (payload: {
      conversationId: string;
      userId: string;
      isTyping: boolean;
    }) => {
      if (payload.userId === currentUserId) return;
      setTypingUsers((prev) => ({
        ...prev,
        [payload.conversationId]: payload.isTyping,
      }));
    };

    const handleConversationUpdated = () => {
      void getConversations({ filter, page: 1, limit: 30 }).then((res) => {
        setConversations(res.data.conversations);
        setTotalUnread(res.data.totalUnread);
        setUnreadMessageCount(res.data.totalUnread);
      });
    };

    socket.on(REALTIME_EVENTS.MESSAGE_NEW, handleNewMessage);
    socket.on(REALTIME_EVENTS.MESSAGES_READ, handleMessagesRead);
    socket.on(REALTIME_EVENTS.TYPING_UPDATE, handleTypingUpdate);
    socket.on(REALTIME_EVENTS.CONVERSATION_UPDATED, handleConversationUpdated);

    return () => {
      socket.off(REALTIME_EVENTS.MESSAGE_NEW, handleNewMessage);
      socket.off(REALTIME_EVENTS.MESSAGES_READ, handleMessagesRead);
      socket.off(REALTIME_EVENTS.TYPING_UPDATE, handleTypingUpdate);
      socket.off(
        REALTIME_EVENTS.CONVERSATION_UPDATED,
        handleConversationUpdated,
      );
    };
  }, [
    socket,
    activeConversationId,
    currentUserId,
    filter,
    setUnreadMessageCount,
  ]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const otherUserId = activeConversation
    ? activeConversation.driverId === currentUserId
      ? activeConversation.passengerId
      : activeConversation.driverId
    : '';

  const handleSelectConversation = (conv: ConversationItem) => {
    if (conv.id === activeConversationId) return;
    setIsLoadingMessages(true);
    setActiveConversationId(conv.id);
    setSearchParams({ conversationId: conv.id });
  };

  const handleFilterChange = (nextFilter: ConversationFilter) => {
    if (nextFilter === filter) return;
    setIsLoadingList(true);
    setFilter(nextFilter);
  };

  const handleSendMessage = async (content: string) => {
    if (!activeConversationId) return;
    setIsSending(true);
    try {
      const res = await sendMessage(activeConversationId, content);
      setMessages((prev) => {
        if (prev.some((m) => m.id === res.data.message.id)) return prev;
        return [...prev, res.data.message];
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
          <MessageSquare className="h-6 w-6 text-fuchsia-400" />
          Messages
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Stay connected with drivers and passengers about your trips.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="flex h-[74vh] min-h-[520px] overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f1a]">
        {isLoadingList ? (
          <div className="flex flex-1 items-center justify-center">
            <LoadingState message="Loading conversations..." />
          </div>
        ) : (
          <>
            <ConversationSidebar
              conversations={conversations}
              activeConversationId={activeConversationId}
              currentUserId={currentUserId}
              filter={filter}
              search={search}
              totalUnread={totalUnread}
              isUserOnline={isUserOnline}
              onFilterChange={handleFilterChange}
              onSearchChange={setSearch}
              onSelectConversation={handleSelectConversation}
            />

            <ChatWindow
              conversation={activeConversation}
              messages={messages}
              currentUserId={currentUserId}
              isLoadingMessages={isLoadingMessages}
              isSending={isSending}
              isOtherUserOnline={Boolean(
                otherUserId && isUserOnline(otherUserId),
              )}
              isOtherUserTyping={Boolean(
                activeConversationId && typingUsers[activeConversationId],
              )}
              onSendMessage={handleSendMessage}
              onTypingChange={(isTyping) => {
                if (activeConversationId) {
                  emitTyping(activeConversationId, isTyping);
                }
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
