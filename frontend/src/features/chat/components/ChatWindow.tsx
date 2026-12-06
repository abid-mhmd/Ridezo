import { ExternalLink, Lock, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import LoadingState from '../../../components/LoadingState';
import type { ChatMessage, ConversationItem } from '../types/chat.types';
import { MessageBubble } from './MessageBubble';

interface ChatWindowProps {
  conversation: ConversationItem | null;
  messages: ChatMessage[];
  currentUserId: string;
  isLoadingMessages: boolean;
  isSending: boolean;
  isOtherUserOnline: boolean;
  isOtherUserTyping: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onTypingChange: (isTyping: boolean) => void;
}

export function ChatWindow({
  conversation,
  messages,
  currentUserId,
  isLoadingMessages,
  isSending,
  isOtherUserOnline,
  isOtherUserTyping,
  onSendMessage,
  onTypingChange,
}: ChatWindowProps) {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isOtherUserTyping]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  if (!conversation) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <p className="text-base font-semibold text-white">
          Select a conversation
        </p>
        <p className="mt-1 max-w-sm text-sm text-slate-400">
          Choose a ride conversation from the left to coordinate pickup points
          and trip details in real time.
        </p>
      </div>
    );
  }

  const otherRole =
    conversation.driverId === currentUserId ? 'Passenger' : 'Driver';
  const displayName =
    [
      conversation.otherParticipant?.firstName,
      conversation.otherParticipant?.lastName,
    ]
      .filter(Boolean)
      .join(' ')
      .trim() ||
    `${otherRole} · #${conversation.rideId.slice(-6).toUpperCase()}`;
  const otherEmail = conversation.otherParticipant?.email;
  const avatar = conversation.otherParticipant?.profilePhoto;
  const routeLabel =
    conversation.ride?.originName && conversation.ride?.destinationName
      ? `${conversation.ride.originName.split(',')[0]} → ${conversation.ride.destinationName.split(',')[0]}`
      : `Ride #${conversation.rideId.slice(-6).toUpperCase()}`;

  const handleInputChange = (value: string) => {
    setDraft(value);
    onTypingChange(Boolean(value.trim()));

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    if (value.trim()) {
      typingTimeoutRef.current = window.setTimeout(() => {
        onTypingChange(false);
      }, 2000);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;

    setDraft('');
    onTypingChange(false);
    await onSendMessage(trimmed);
  };

  return (
    <section className="flex flex-1 flex-col bg-[#0b0d17]">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0f1220] px-5 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-fuchsia-500/15 text-xs font-semibold text-fuchsia-200">
              {avatar ? (
                <img
                  src={avatar}
                  alt={displayName}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                displayName.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-white">
                  {displayName}
                </h2>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                  {otherRole}
                </span>
              </div>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOtherUserOnline ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
                <span>{isOtherUserOnline ? 'Online' : 'Offline'}</span>
                {otherEmail && <span>· {otherEmail}</span>}
                <span className="text-fuchsia-300/80">· {routeLabel}</span>
              </p>
            </div>
          </div>

          <Link
            to={`/rides/${conversation.rideId}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/20"
          >
            View Trip
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>
      {/* Messages Feed */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {isLoadingMessages ? (
          <LoadingState message="Loading messages..." />
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No messages yet. Say hello to coordinate your ride!
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUserId}
            />
          ))
        )}

        {isOtherUserTyping && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="rounded-full border border-white/10 bg-[#151828] px-2.5 py-1">
              •••
            </span>
            <span>{otherRole} is typing...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="border-t border-white/10 bg-[#0f1220] px-5 py-3"
      >
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141726] px-3 py-2 focus-within:border-fuchsia-500/50">
          <input
            type="text"
            value={draft}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={`Write a message to ${otherRole.toLowerCase()}...`}
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSending}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-500 text-white transition hover:bg-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Lock className="h-3 w-3" />
            Protected Ridezo communication · Never share UPI PINs or passwords
          </span>
          <span>Press Enter to send</span>
        </div>
      </form>
    </section>
  );
}
