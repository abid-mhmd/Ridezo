import { Check, CheckCheck } from 'lucide-react';

import type { ChatMessage } from '../types/chat.types';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
}

function formatMessageTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  if (message.type === 'system') {
    return (
      <div className="my-3 flex justify-center">
        <div className="rounded-full border border-white/10 bg-[#151828] px-3.5 py-1.5 text-xs text-slate-300">
          <span>{message.content}</span>
          <span className="ml-2 text-[10px] text-slate-500">
            {formatMessageTime(message.createdAt)}
          </span>
        </div>
      </div>
    );
  }

  const isReadByRecipient = message.readBy.some(
    (receipt) => receipt.userId !== message.senderId,
  );

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isOwn
            ? 'rounded-br-sm bg-fuchsia-500 text-white'
            : 'rounded-bl-sm border border-white/10 bg-[#151828] text-slate-100'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
      </div>

      <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
        <span>{formatMessageTime(message.createdAt)}</span>
        {isOwn &&
          (isReadByRecipient ? (
            <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Check className="h-3.5 w-3.5 text-slate-500" />
          ))}
      </div>
    </div>
  );
}
