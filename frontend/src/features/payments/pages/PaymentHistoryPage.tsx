import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  ExternalLink,
  IndianRupee,
  Receipt,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import EmptyState from '../../../components/EmptyState';
import LoadingState from '../../../components/LoadingState';
import { getMyProfile } from '../../user/api/profile.api';
import { getMyPayments, type PaymentPaginationMeta } from '../api/payment.api';
import {
  PaymentStatusBadge,
  RefundStatusBadge,
} from '../components/PaymentStatusBadge';
import RefundRequestModal from '../components/RefundRequestModal';
import type { Payment, PaymentStatus } from '../types/payment.types';

type RoleTab = 'all' | 'passenger' | 'driver';
type StatusFilter = '' | PaymentStatus;

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PaymentHistoryPage() {
  const navigate = useNavigate();

  const [currentUserId, setCurrentUserId] = useState('');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<PaymentPaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [roleTab, setRoleTab] = useState<RoleTab>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);

  useEffect(() => {
    let isActive = true;
    void getMyProfile()
      .then((profile) => {
        if (isActive) setCurrentUserId(profile.id);
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    async function loadPayments() {
      try {
        setIsLoading(true);
        setError('');
        const result = await getMyPayments({
          page,
          limit: 10,
          role: roleTab,
          status: statusFilter,
        });
        if (!isActive) return;
        setPayments(result.payments);
        setMeta(result.meta);
      } catch (err: unknown) {
        if (!isActive) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load payment history.',
        );
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void loadPayments();

    return () => {
      isActive = false;
    };
  }, [page, roleTab, statusFilter, refreshKey]);

  const handleRefundSubmitted = (updated: Payment) => {
    setPayments((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-16 font-sans text-white">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Payments &amp; Refunds
          </h1>
          <p className="mt-1 text-xs text-[#929bad]">
            Track ride payments, receipts, driver earnings, and refund requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#252e3e] bg-[#111722] px-3.5 py-2 text-xs font-medium text-[#c7cddd] transition hover:text-white"
        >
          <RefreshCw size={13} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252e3e] bg-[#111722] p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All Transactions' },
              { id: 'passenger', label: 'Paid by Me' },
              { id: 'driver', label: 'Received as Driver' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setRoleTab(tab.id);
                setPage(1);
              }}
              className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                roleTab === tab.id
                  ? 'border-[#8b78ff] bg-[#8b78ff]/20 text-white'
                  : 'border-[#252e3e] bg-[#080b12] text-[#929bad] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by payment status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as StatusFilter);
            setPage(1);
          }}
          className="rounded-xl border border-[#252e3e] bg-[#080b12] px-3.5 py-2 text-xs text-white outline-none focus:border-[#8b78ff]"
        >
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <LoadingState message="Loading payment history..." />
      ) : payments.length === 0 ? (
        <EmptyState
          title="No payment transactions yet"
          description="Completed ride payments and refund requests will appear here."
          icon={<CreditCard size={24} />}
        />
      ) : (
        <div className="space-y-4">
          {payments.map((item) => {
            const isIncoming =
              Boolean(currentUserId) && item.driverId === currentUserId;
            const canRequestRefund =
              !isIncoming &&
              item.status === 'paid' &&
              item.refund.status === 'none';

            return (
              <article
                key={item.id}
                className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#252e3e] pb-3.5">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        isIncoming
                          ? 'border-[#36e0c0]/25 bg-[#36e0c0]/10 text-[#36e0c0]'
                          : 'border-[#8b78ff]/25 bg-[#8b78ff]/10 text-[#b6a8ff]'
                      }`}
                    >
                      {isIncoming ? (
                        <ArrowDownLeft size={18} />
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-white">
                          {item.routeSnapshot.originName} →{' '}
                          {item.routeSnapshot.destinationName}
                        </h2>
                        <PaymentStatusBadge status={item.status} />
                        <RefundStatusBadge status={item.refund.status} />
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#929bad]">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={11} />
                          {formatDateTime(item.createdAt)}
                        </span>
                        <span className="font-mono">{item.receipt}</span>
                        <span>
                          {item.routeSnapshot.seatsBooked} seat
                          {item.routeSnapshot.seatsBooked > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p
                      className={`flex items-center justify-end text-lg font-bold ${
                        isIncoming ? 'text-[#36e0c0]' : 'text-white'
                      }`}
                    >
                      {isIncoming ? '+' : '-'}
                      <IndianRupee size={15} />
                      {item.amount.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10px] uppercase text-[#929bad]">
                      {isIncoming ? 'Driver Credit' : 'Ride Fare'}
                    </p>
                  </div>
                </div>

                {/* Gateway & Refund Info */}
                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
                  <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
                    <p className="text-[10px] uppercase text-[#929bad]">
                      Order ID
                    </p>
                    <p className="mt-0.5 truncate font-mono text-white">
                      {item.gatewayOrderId}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
                    <p className="text-[10px] uppercase text-[#929bad]">
                      Payment ID
                    </p>
                    <p className="mt-0.5 truncate font-mono text-white">
                      {item.gatewayPaymentId || '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
                    <p className="text-[10px] uppercase text-[#929bad]">
                      Paid At
                    </p>
                    <p className="mt-0.5 text-white">
                      {item.paidAt ? formatDateTime(item.paidAt) : '—'}
                    </p>
                  </div>
                </div>

                {item.refund.status !== 'none' && (
                  <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 px-3.5 py-2.5 text-xs text-[#c7cddd]">
                    <span className="font-semibold text-purple-300">
                      Refund ({item.refund.status}):
                    </span>{' '}
                    ₹{item.refund.amount.toLocaleString('en-IN')}
                    {item.refund.reason ? ` — "${item.refund.reason}"` : ''}
                    {item.refund.adminNote && (
                      <span className="block pt-1 text-[11px] text-[#929bad]">
                        Admin note: {item.refund.adminNote}
                      </span>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {canRequestRefund && (
                    <button
                      type="button"
                      onClick={() => setRefundTarget(item)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                    >
                      <RotateCcw size={13} />
                      Request Refund
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      navigate('/payments/status', {
                        state: { payment: item, bookingId: item.bookingId },
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#252e3e] bg-[#080b12] px-3.5 py-2 text-xs font-medium text-[#c7cddd] transition hover:text-white"
                  >
                    <Receipt size={13} />
                    View Receipt
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/bookings/${item.bookingId}${isIncoming ? '?role=driver' : ''}`,
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#8b78ff]/35 bg-[#8b78ff]/15 px-3.5 py-2 text-xs font-semibold text-[#c7bfff] transition hover:bg-[#8b78ff]/25"
                  >
                    <ExternalLink size={13} />
                    View Booking
                  </button>
                </div>
              </article>
            );
          })}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#252e3e] bg-[#111722] px-4 py-3 text-xs">
              <span className="text-[#929bad]">
                Page <strong className="text-white">{meta.page}</strong> of{' '}
                <strong className="text-white">{meta.totalPages}</strong> (
                {meta.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded-lg border border-[#252e3e] bg-[#080b12] px-3 py-1.5 text-xs text-white transition hover:border-[#8b78ff]/50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  className="cursor-pointer rounded-lg border border-[#252e3e] bg-[#080b12] px-3 py-1.5 text-xs text-white transition hover:border-[#8b78ff]/50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {refundTarget && (
        <RefundRequestModal
          payment={refundTarget}
          onClose={() => setRefundTarget(null)}
          onSubmitted={handleRefundSubmitted}
        />
      )}
    </div>
  );
}
