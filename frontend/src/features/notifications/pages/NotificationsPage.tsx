import { CheckCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { REALTIME_EVENTS } from '../../../common/constants/realtime.constants';
import EmptyState from '../../../components/EmptyState';
import LoadingState from '../../../components/LoadingState';
import { useRealtime } from '../../../context/realtime-context';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications.api';
import { NotificationCard } from '../components/NotificationCard';
import type {
  NotificationCategory,
  NotificationItem,
  NotificationFilterTab,
} from '../types/notification.types';
import { groupNotificationsByDate } from '../utils/notification-group.utils';

const FILTER_TABS: { key: NotificationFilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'safety', label: 'Safety' },
  { key: 'ride', label: 'Rides' },
  { key: 'booking', label: 'Bookings' },
  { key: 'message', label: 'Messages' },
  { key: 'payment', label: 'Payments' },
  // { key: 'account', label: 'Account & Docs' },
];

export default function NotificationsPage() {
  const { socket, setUnreadNotificationCount } = useRealtime();

  const [activeTab, setActiveTab] = useState<NotificationFilterTab>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(
    {},
  );
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTabChange = (tab: NotificationFilterTab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setIsLoading(true);
    setError(null);
  };

  useEffect(() => {
    let isCancelled = false;

    const loadNotifications = async () => {
      try {
        const response = await getNotifications({
          unreadOnly: activeTab === 'unread',
          category:
            activeTab !== 'all' && activeTab !== 'unread'
              ? (activeTab as NotificationCategory)
              : undefined,
          page: 1,
          limit: 30,
        });

        if (isCancelled) return;

        setNotifications(response.data.notifications);
        setUnreadCount(response.data.unreadCount);
        setCategoryCounts(response.data.categoryCounts ?? {});
        setTotalCount(response.meta.total);
        setUnreadNotificationCount(response.data.unreadCount);
        setError(null);
      } catch (err) {
        if (isCancelled) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load notifications.',
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadNotifications();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, setUnreadNotificationCount]);

  // Prepend live notifications as they arrive over Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (incoming: NotificationItem) => {
      setUnreadCount((prev) => prev + 1);
      setCategoryCounts((prev) => ({
        ...prev,
        [incoming.category]: (prev[incoming.category] ?? 0) + 1,
      }));

      const matchesTab =
        activeTab === 'all' ||
        activeTab === 'unread' ||
        activeTab === incoming.category;

      if (matchesTab) {
        setNotifications((prev) => {
          if (prev.some((item) => item.id === incoming.id)) return prev;
          return [incoming, ...prev];
        });
      }
    };

    socket.on(REALTIME_EVENTS.NOTIFICATION_NEW, handleNewNotification);

    return () => {
      socket.off(REALTIME_EVENTS.NOTIFICATION_NEW, handleNewNotification);
    };
  }, [socket, activeTab]);

  const handleMarkRead = async (notificationId: string) => {
    setMarkingId(notificationId);
    try {
      const response = await markNotificationRead(notificationId);
      setNotifications((prev) =>
        activeTab === 'unread'
          ? prev.filter((item) => item.id !== notificationId)
          : prev.map((item) =>
              item.id === notificationId ? response.data.notification : item,
            ),
      );
      setUnreadCount(response.data.unreadCount);
      setUnreadNotificationCount(response.data.unreadCount);
    } catch {
      // Keep UI stable if request fails
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setIsMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setNotifications((prev) =>
        activeTab === 'unread'
          ? []
          : prev.map((item) => ({
              ...item,
              isRead: true,
              readAt: item.readAt ?? new Date().toISOString(),
            })),
      );
      setUnreadCount(0);
      setUnreadNotificationCount(0);
    } finally {
      setIsMarkingAll(false);
    }
  };

  const grouped = useMemo(
    () => groupNotificationsByDate(notifications),
    [notifications],
  );

  const getTabCount = (key: NotificationFilterTab): number => {
    if (key === 'all') {
      const sum = Object.values(categoryCounts).reduce((a, b) => a + b, 0);
      return sum || totalCount;
    }
    if (key === 'unread') return unreadCount;
    return categoryCounts[key] ?? 0;
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-0.5 text-[11px] font-semibold text-fuchsia-300">
                {unreadCount} New
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Real-time updates regarding your rides, bookings, messages, and
            account.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleMarkAllRead()}
          disabled={unreadCount === 0 || isMarkingAll}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-fuchsia-500/35 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark all as read
        </button>
      </div>

      {/* Filter Pills */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const count = getTabCount(tab.key);
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                isActive
                  ? 'border-fuchsia-500/60 bg-fuchsia-500/15 text-white shadow-[0_0_12px_rgba(217,70,239,0.18)]'
                  : 'border-white/10 bg-[#0e111d] text-slate-300 hover:border-white/20 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                  isActive
                    ? 'bg-fuchsia-500/30 text-fuchsia-100'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="mt-6">
        {isLoading ? (
          <LoadingState message="Loading notifications..." />
        ) : error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            {error}
          </div>
        ) : grouped.length === 0 ? (
          <EmptyState
            title="No notifications yet"
            description="You're all caught up. Updates for bookings, rides, and messages will appear here in real time."
          />
        ) : (
          <div className="space-y-6">
            {grouped.map((group) => (
              <section key={group.label}>
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="text-[10px] font-semibold tracking-[0.14em] text-slate-500">
                    {group.label}
                  </h2>
                  <div className="h-px flex-1 bg-white/[0.07]" />
                </div>

                <div className="space-y-2.5">
                  {group.items.map((item) => (
                    <NotificationCard
                      key={item.id}
                      notification={item}
                      onMarkRead={(id) => void handleMarkRead(id)}
                      isMarkingRead={markingId === item.id}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
