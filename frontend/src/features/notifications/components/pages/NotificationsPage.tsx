import { CheckCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { REALTIME_EVENTS } from '../../../../common/constants/realtime.constants';
import EmptyState from '../../../../components/EmptyState';
import LoadingState from '../../../../components/LoadingState';
import { useRealtime } from '../../../../context/realtime-context';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../api/notifications.api';
import { NotificationCard } from '../NotificationCard';
import type {
  NotificationCategory,
  NotificationFilterTab,
  NotificationItem,
} from '../../types/notification.types';
import { groupNotificationsByDate } from '../../utils/notification-group.utils';

const FILTER_TABS: { key: NotificationFilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'booking', label: 'Bookings' },
  { key: 'ride', label: 'Rides' },
  { key: 'message', label: 'Messages' },
  { key: 'account', label: 'Account & Docs' },
  { key: 'safety', label: 'Safety' },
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
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">Notifications</h1>
            {unreadCount > 0 && (
              <span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-300">
                {unreadCount} New
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Real-time updates regarding your rides, bookings, messages, and
            account.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleMarkAllRead()}
          disabled={unreadCount === 0 || isMarkingAll}
          className="inline-flex items-center gap-2 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/10 px-3.5 py-2 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck className="h-4 w-4" />
          Mark all as read
        </button>
      </div>

      {/* Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const count = getTabCount(tab.key);
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'border-fuchsia-500/60 bg-fuchsia-500/15 text-white'
                  : 'border-white/10 bg-[#11131f] text-slate-300 hover:border-white/20'
              }`}
            >
              <span>{tab.label}</span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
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
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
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
                <h2 className="mb-3 text-[11px] font-semibold tracking-widest text-slate-400">
                  {group.label}
                </h2>
                <div className="space-y-3">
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
    </div>
  );
}
