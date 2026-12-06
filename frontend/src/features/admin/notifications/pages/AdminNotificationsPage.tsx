import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Megaphone,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import EmptyState from '../../../../components/EmptyState';
import LoadingState from '../../../../components/LoadingState';
import type {
  NotificationCategory,
  NotificationDeliveryStatus,
  NotificationItem,
} from '../../../notifications/types/notification.types';
import { formatNotificationTime } from '../../../notifications/utils/notification-group.utils';
import {
  getAdminNotifications,
  sendAdminAnnouncement,
  type AdminNotificationCounts,
} from '../api/admin-notifications.api';

interface AdminNotificationsPageProps {
  accessToken: string;
}

type LogTab = 'all' | 'unread' | 'failed' | 'retrying' | 'delivered';

const INITIAL_COUNTS: AdminNotificationCounts = {
  total: 0,
  pending: 0,
  delivered: 0,
  retrying: 0,
  failed: 0,
  unread: 0,
};

const STATUS_BADGE: Record<NotificationDeliveryStatus, string> = {
  delivered: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  retrying: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300',
  failed: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

export default function AdminNotificationsPage({
  accessToken,
}: AdminNotificationsPageProps) {
  const [activeTab, setActiveTab] = useState<LogTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [counts, setCounts] = useState<AdminNotificationCounts>(INITIAL_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Announcement modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('system');
  const [recipientId, setRecipientId] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const load = async () => {
      try {
        const deliveryStatus: NotificationDeliveryStatus | undefined =
          activeTab === 'failed' ||
          activeTab === 'retrying' ||
          activeTab === 'delivered'
            ? activeTab
            : undefined;

        const res = await getAdminNotifications(accessToken, {
          page: 1,
          limit: 25,
          search: search.trim() || undefined,
          category:
            categoryFilter !== 'all'
              ? (categoryFilter as NotificationCategory)
              : undefined,
          deliveryStatus,
          unreadOnly: activeTab === 'unread',
        });

        if (isCancelled) return;
        setNotifications(res.data.notifications);
        setCounts(res.data.counts ?? INITIAL_COUNTS);
        setError(null);
      } catch (err) {
        if (isCancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load notification logs.',
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [accessToken, activeTab, categoryFilter, search, refreshTick]);

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || isSending) return;

    setIsSending(true);
    setFeedback(null);
    try {
      const res = await sendAdminAnnouncement(accessToken, {
        title: title.trim(),
        body: body.trim(),
        category,
        ...(recipientId.trim() ? { recipientId: recipientId.trim() } : {}),
      });
      setFeedback(
        `Sent to ${res.data.sentCount} of ${res.data.targetedCount} recipient(s).`,
      );
      setTitle('');
      setBody('');
      setRecipientId('');
      setIsModalOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to send announcement.',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">
              Notifications Management
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              <RefreshCw className="h-3 w-3" />
              Delivery Engine Active
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Monitor notification delivery logs and dispatch real-time system
            announcements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setIsModalOpen(true);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:opacity-95"
        >
          <Megaphone className="h-4 w-4" />
          Send Announcement
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-4 py-3 text-xs text-fuchsia-200">
          {feedback}
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-white/10 bg-[#111424] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Pending</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{counts.pending}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Queued records</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111424] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Delivered</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {counts.delivered}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Persisted &amp; pushed
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111424] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Retrying</span>
            <RefreshCw className="h-4 w-4 text-yellow-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {counts.retrying}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Retry queue</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111424] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Failed</span>
            <AlertCircle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{counts.failed}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Delivery errors</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111424] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Unread</span>
            <Bell className="h-4 w-4 text-fuchsia-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{counts.unread}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Total logs: {counts.total}
          </p>
        </div>
      </div>

      {/* Filter Bar + Table */}
      <div className="rounded-2xl border border-white/10 bg-[#0d0f1a] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'all', label: 'All', badge: counts.total },
                { key: 'unread', label: 'Unread', badge: counts.unread },
                { key: 'failed', label: 'Failed', badge: counts.failed },
                { key: 'retrying', label: 'Retrying', badge: counts.retrying },
                {
                  key: 'delivered',
                  label: 'Delivered',
                  badge: counts.delivered,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setActiveTab(t.key);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === t.key
                    ? 'border-fuchsia-500/60 bg-fuchsia-500/15 text-white'
                    : 'border-white/10 bg-[#141726] text-slate-300 hover:border-white/20'
                }`}
              >
                <span>{t.label}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                  {t.badge}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setIsLoading(true);
                  setSearch(e.target.value);
                }}
                placeholder="Search title, body, or ID..."
                className="rounded-lg border border-white/10 bg-[#141726] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-fuchsia-500/50"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setIsLoading(true);
                setCategoryFilter(e.target.value);
              }}
              className="rounded-lg border border-white/10 bg-[#141726] px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-fuchsia-500/50"
            >
              <option value="all">All Categories</option>
              <option value="booking">Booking</option>
              <option value="ride">Ride</option>
              <option value="message">Message</option>
              <option value="account">Account</option>
              <option value="safety">Safety</option>
              <option value="payment">Payment</option>
              <option value="system">System</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          {isLoading ? (
            <LoadingState message="Loading notification logs..." />
          ) : error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              {error}
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              title="No matching notifications"
              description="Try adjusting your filters or send a system announcement."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Notification</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Category / Event</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Delivery</th>
                    <th className="px-4 py-3">Attempts</th>
                    <th className="py-3 pl-4 text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {notifications.map((n) => (
                    <tr key={n.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-white">{n.title}</p>
                        <p className="mt-0.5 line-clamp-1 text-slate-400">
                          {n.body}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                        #{n.recipientId.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-200">
                          {n.category}
                        </span>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {n.type}
                        </p>
                      </td>
                      <td className="px-4 py-3 uppercase text-slate-300">
                        {n.channel}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            STATUS_BADGE[n.deliveryStatus] ??
                            STATUS_BADGE.delivered
                          }`}
                        >
                          {n.deliveryStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{n.attempts}</td>
                      <td className="py-3 pl-4 text-right text-slate-400">
                        {formatNotificationTime(n.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Send Announcement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111424] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-bold text-white">
                Send Announcement
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleBroadcast(e)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Scheduled maintenance or service update"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d17] px-3.5 py-2 text-sm text-white outline-none focus:border-fuchsia-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Message Body
                </label>
                <textarea
                  rows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a clear message for recipients..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d17] px-3.5 py-2 text-sm text-white outline-none focus:border-fuchsia-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as NotificationCategory)
                    }
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d17] px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
                  >
                    <option value="system">System</option>
                    <option value="safety">Safety</option>
                    <option value="account">Account</option>
                    <option value="ride">Ride</option>
                    <option value="booking">Booking</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Recipient User ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    placeholder="Leave blank for all users"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d17] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-fuchsia-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-fuchsia-500 px-4 py-2 text-xs font-semibold text-white hover:bg-fuchsia-400 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isSending ? 'Sending...' : 'Send Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
