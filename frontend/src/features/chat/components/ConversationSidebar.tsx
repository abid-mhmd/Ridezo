import { Search } from 'lucide-react';

import type { ConversationFilter, ConversationItem } from '../types/chat.types';

interface ConversationSidebarProps {
  conversations: ConversationItem[];
  activeConversationId: string | null;
  currentUserId: string;
  filter: ConversationFilter;
  search: string;
  totalUnread: number;
  isUserOnline: (userId: string) => boolean;
  onFilterChange: (filter: ConversationFilter) => void;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversation: ConversationItem) => void;
}

function formatSidebarTime(isoDate: string | null): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getDisplayName(conv: ConversationItem, fallbackRole: string): string {
  const fullName = [
    conv.otherParticipant?.firstName,
    conv.otherParticipant?.lastName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  return (
    fullName || `${fallbackRole} · #${conv.rideId.slice(-6).toUpperCase()}`
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getRouteLabel(conv: ConversationItem): string {
  if (conv.ride?.originName && conv.ride?.destinationName) {
    const origin = conv.ride.originName.split(',')[0];
    const dest = conv.ride.destinationName.split(',')[0];
    return `${origin} → ${dest}`;
  }
  return `Ride #${conv.rideId.slice(-6).toUpperCase()}`;
}

export function ConversationSidebar({
  conversations,
  activeConversationId,
  currentUserId,
  filter,
  search,
  totalUnread,
  isUserOnline,
  onFilterChange,
  onSearchChange,
  onSelectConversation,
}: ConversationSidebarProps) {
  const filters: { key: ConversationFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    {
      key: 'unread',
      label: totalUnread > 0 ? `Unread (${totalUnread})` : 'Unread',
    },
  ];

  const filteredConversations = conversations.filter((conv) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const roleLabel = conv.driverId === currentUserId ? 'Passenger' : 'Driver';
    const name = getDisplayName(conv, roleLabel).toLowerCase();
    const email = (conv.otherParticipant?.email ?? '').toLowerCase();
    const route = getRouteLabel(conv).toLowerCase();
    const lastMsg = (conv.lastMessageText ?? '').toLowerCase();

    return (
      name.includes(q) ||
      email.includes(q) ||
      route.includes(q) ||
      lastMsg.includes(q)
    );
  });

  return (
    <aside className="flex h-full w-full flex-col border-r border-white/10 bg-[#0d0f1a] md:w-80 lg:w-96">
      {/* Search & Filter Pills */}
      <div className="border-b border-white/10 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, email, or route..."
            className="w-full rounded-lg border border-white/10 bg-[#141726] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-fuchsia-500/50"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {filters.map((item) => {
            const isActive = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onFilterChange(item.key)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  isActive
                    ? 'border-fuchsia-500/60 bg-fuchsia-500/15 text-white'
                    : 'border-white/10 bg-[#141726] text-slate-300 hover:border-white/20'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 divide-y divide-white/5 overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-400">
            No conversations found.
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const otherUserId =
              conv.driverId === currentUserId
                ? conv.passengerId
                : conv.driverId;
            const roleLabel =
              conv.driverId === currentUserId ? 'Passenger' : 'Driver';
            const displayName = getDisplayName(conv, roleLabel);
            const email = conv.otherParticipant?.email;
            const avatar = conv.otherParticipant?.profilePhoto;
            const routeLabel = getRouteLabel(conv);
            const isActive = conv.id === activeConversationId;
            const online = isUserOnline(otherUserId);

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv)}
                className={`flex w-full items-start gap-3 p-4 text-left transition ${
                  isActive
                    ? 'border-l-2 border-l-fuchsia-500 bg-white/[0.06]'
                    : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-fuchsia-500/15 text-xs font-semibold text-fuchsia-200">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={displayName}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    getInitials(displayName)
                  )}
                  {online && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#0d0f1a] bg-emerald-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-white">
                        {displayName}
                      </span>
                      <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                        {roleLabel}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatSidebarTime(conv.lastMessageAt ?? conv.updatedAt)}
                    </span>
                  </div>

                  {email && (
                    <p className="truncate text-[11px] text-slate-400">
                      {email}
                    </p>
                  )}

                  <p className="mt-0.5 truncate text-xs text-fuchsia-300/80">
                    {routeLabel}
                  </p>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-slate-400">
                      {conv.lastMessageText ?? 'Start the conversation...'}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-fuchsia-500 px-1.5 text-[10px] font-bold text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
