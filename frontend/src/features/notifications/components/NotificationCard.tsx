import {
  AlertTriangle,
  Bell,
  Car,
  CheckCircle2,
  CreditCard,
  MessageSquare,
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
  { label: string; icon: typeof Bell; accentClass: string; badgeClass: string }
> = {
  safety: {
    label: 'SAFETY ALERT',
    icon: AlertTriangle,
    accentClass: 'border-l-rose-500 bg-rose-500/5',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  booking: {
    label: 'BOOKING',
    icon: Ticket,
    accentClass: 'border-l-fuchsia-500 bg-fuchsia-500/5',
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  },
  ride: {
    label: 'RIDE UPDATE',
    icon: Car,
    accentClass: 'border-l-indigo-500 bg-indigo-500/5',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  message: {
    label: 'MESSAGES',
    icon: MessageSquare,
    accentClass: 'border-l-purple-500 bg-purple-500/5',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  payment: {
    label: 'PAYMENT',
    icon: CreditCard,
    accentClass: 'border-l-sky-500 bg-sky-500/5',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  account: {
    label: 'ACCOUNT & DOCS',
    icon: ShieldCheck,
    accentClass: 'border-l-emerald-500 bg-emerald-500/5',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  system: {
    label: 'SYSTEM',
    icon: Bell,
    accentClass: 'border-l-slate-500 bg-slate-500/5',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
};

function getPrimaryAction(notification: NotificationItem): {
  label: string;
  url: string | null;
} {
  if (notification.metadata.actionUrl) {
    const label =
      notification.category === 'message'
        ? 'Reply'
        : notification.category === 'booking'
          ? 'View Booking'
          : 'View Details';
    return { label, url: notification.metadata.actionUrl };
  }

  if (notification.metadata.conversationId) {
    return {
      label: 'Reply',
      url: `/messages?conversationId=${notification.metadata.conversationId}`,
    };
  }

  if (notification.metadata.bookingId) {
    return {
      label: 'View Booking',
      url: `/bookings/${notification.metadata.bookingId}`,
    };
  }

  if (notification.metadata.rideId) {
    return {
      label: 'View Ride',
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
    <div
      className={`rounded-xl border border-white/10 p-4 transition-colors ${
        !notification.isRead
          ? `border-l-4 ${meta.accentClass}`
          : 'bg-[#11131f]/80 hover:bg-[#151828]'
      }`}
    >
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200">
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <h3 className="text-sm font-semibold text-white">
                {notification.title}
              </h3>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{formatNotificationTime(notification.createdAt)}</span>
              {!notification.isRead && (
                <span
                  className="h-2 w-2 rounded-full bg-fuchsia-400"
                  title="Unread"
                />
              )}
            </div>
          </div>

          <p className="mt-1.5 text-sm text-slate-300">{notification.body}</p>

          {notification.metadata.routeLabel && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300">
              <span>{notification.metadata.routeLabel}</span>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {primaryAction.url && (
                <button
                  type="button"
                  onClick={handleActionClick}
                  className="rounded-lg bg-fuchsia-500/90 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-fuchsia-500"
                >
                  {primaryAction.label}
                </button>
              )}
            </div>

            {!notification.isRead && (
              <button
                type="button"
                disabled={isMarkingRead}
                onClick={() => onMarkRead(notification.id)}
                className="inline-flex items-center gap-1 text-xs text-slate-400 transition hover:text-white disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark as read
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
