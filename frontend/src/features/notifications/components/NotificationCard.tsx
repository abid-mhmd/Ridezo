import {
  AlertTriangle,
  Bell,
  Car,
  Check,
  CreditCard,
  ExternalLink,
  MessageSquare,
  Reply,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type {
  NotificationCategory,
  NotificationItem,
} from '../types/notification.types';
import { formatNotificationTime } from '../utils/notification-group.utils';

interface NotificationCardProps {
  notification: NotificationItem;
  onMarkRead: (id: string) => void;
  isMarkingRead?: boolean;
}

const CATEGORY_META: Record<
  NotificationCategory,
  {
    label: string;
    icon: typeof Bell;
    unreadCardClass: string;
    iconBoxClass: string;
    badgeClass: string;
    primaryBtnClass: string;
  }
> = {
  safety: {
    label: 'SAFETY ALERT',
    icon: AlertTriangle,
    unreadCardClass:
      'border-rose-500/25 border-l-[3px] border-l-rose-500 bg-gradient-to-r from-rose-500/[0.08] via-[#111424] to-[#0e111d]',
    iconBoxClass: 'border-rose-500/30 bg-rose-500/15 text-rose-400',
    badgeClass: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
    primaryBtnClass: 'bg-rose-500 text-white hover:bg-rose-400',
  },
  booking: {
    label: 'BOOKING',
    icon: Ticket,
    unreadCardClass:
      'border-fuchsia-500/25 border-l-[3px] border-l-fuchsia-500 bg-gradient-to-r from-fuchsia-500/[0.07] via-[#111424] to-[#0e111d]',
    iconBoxClass: 'border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-300',
    badgeClass: 'border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-300',
    primaryBtnClass:
      'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white hover:opacity-95',
  },
  ride: {
    label: 'RIDE UPDATE',
    icon: Car,
    unreadCardClass:
      'border-indigo-500/25 border-l-[3px] border-l-indigo-400 bg-gradient-to-r from-indigo-500/[0.07] via-[#111424] to-[#0e111d]',
    iconBoxClass: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300',
    badgeClass: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300',
    primaryBtnClass:
      'bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white hover:opacity-95',
  },
  message: {
    label: 'MESSAGES',
    icon: MessageSquare,
    unreadCardClass:
      'border-purple-500/25 border-l-[3px] border-l-purple-400 bg-gradient-to-r from-purple-500/[0.06] via-[#111424] to-[#0e111d]',
    iconBoxClass: 'border-purple-500/30 bg-purple-500/15 text-purple-300',
    badgeClass: 'border-purple-500/30 bg-purple-500/15 text-purple-300',
    primaryBtnClass:
      'border border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/10',
  },
  payment: {
    label: 'PAYMENT',
    icon: CreditCard,
    unreadCardClass:
      'border-sky-500/25 border-l-[3px] border-l-sky-400 bg-gradient-to-r from-sky-500/[0.07] via-[#111424] to-[#0e111d]',
    iconBoxClass: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    badgeClass: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    primaryBtnClass:
      'border border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/10',
  },
  account: {
    label: 'ACCOUNT & DOCS',
    icon: ShieldCheck,
    unreadCardClass:
      'border-emerald-500/25 border-l-[3px] border-l-emerald-400 bg-gradient-to-r from-emerald-500/[0.06] via-[#111424] to-[#0e111d]',
    iconBoxClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
    primaryBtnClass:
      'border border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/10',
  },
  system: {
    label: 'SYSTEM',
    icon: Bell,
    unreadCardClass:
      'border-slate-500/25 border-l-[3px] border-l-slate-400 bg-[#111424]',
    iconBoxClass: 'border-white/10 bg-white/5 text-slate-300',
    badgeClass: 'border-white/10 bg-white/5 text-slate-300',
    primaryBtnClass:
      'border border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/10',
  },
};

function getPrimaryAction(notification: NotificationItem): {
  label: string;
  url: string | null;
  isReply?: boolean;
} {
  if (notification.metadata.actionUrl) {
    const isReply = notification.category === 'message';
    const label = isReply
      ? 'Reply'
      : notification.category === 'booking'
        ? 'Review Booking'
        : 'View Details';
    return { label, url: notification.metadata.actionUrl, isReply };
  }

  if (notification.metadata.conversationId) {
    return {
      label: 'Reply',
      url: `/messages?conversationId=${notification.metadata.conversationId}`,
      isReply: true,
    };
  }

  if (notification.metadata.bookingId) {
    return {
      label: 'Review Booking',
      url: `/bookings/${notification.metadata.bookingId}`,
    };
  }

  if (notification.metadata.rideId) {
    return {
      label: 'View Trip',
      url: `/rides/${notification.metadata.rideId}`,
    };
  }

  return { label: '', url: null };
}

export function NotificationCard({
  notification,
  onMarkRead,
  isMarkingRead = false,
}: NotificationCardProps) {
  const navigate = useNavigate();
  const meta = CATEGORY_META[notification.category] ?? CATEGORY_META.system;
  const Icon = meta.icon;
  const primaryAction = getPrimaryAction(notification);

  const handleActionClick = () => {
    if (!notification.isRead) {
      onMarkRead(notification.id);
    }
    if (primaryAction.url) {
      navigate(primaryAction.url);
    }
  };

  return (
    <article
      className={`rounded-xl border px-4 py-3.5 transition-colors ${
        !notification.isRead
          ? meta.unreadCardClass
          : 'border-white/[0.08] bg-[#0e111d]/90 hover:border-white/15 hover:bg-[#121626]'
      }`}
    >
      <div className="flex items-start gap-3.5">
        {/* Category Icon */}
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.iconBoxClass}`}
        >
          <Icon className="h-4 w-4" />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <h3 className="text-[13px] font-semibold text-white">
                {notification.title}
              </h3>
            </div>

            <div className="flex shrink-0 items-center gap-2 pt-0.5 text-[11px] text-slate-500">
              <span>{formatNotificationTime(notification.createdAt)}</span>
              {!notification.isRead && (
                <span
                  className="h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.75)]"
                  title="Unread"
                />
              )}
            </div>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
            {notification.body}
          </p>

          {notification.metadata.routeLabel && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#171b2e]/90 px-2.5 py-1 text-[11px] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400" />
              <span>{notification.metadata.routeLabel}</span>
            </div>
          )}

          {/* Action Footer */}
          {(primaryAction.url || !notification.isRead) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {primaryAction.url && (
                  <button
                    type="button"
                    onClick={handleActionClick}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                      !notification.isRead
                        ? meta.primaryBtnClass
                        : 'border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {primaryAction.isReply ? (
                      <Reply className="h-3 w-3" />
                    ) : (
                      <ExternalLink className="h-3 w-3" />
                    )}
                    {primaryAction.label}
                  </button>
                )}
              </div>

              {!notification.isRead && (
                <button
                  type="button"
                  disabled={isMarkingRead}
                  onClick={() => onMarkRead(notification.id)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-slate-500 transition hover:text-slate-200 disabled:opacity-50"
                >
                  <Check className="h-3 w-3" />
                  Mark as read
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
