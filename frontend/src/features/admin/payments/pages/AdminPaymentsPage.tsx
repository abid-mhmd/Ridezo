import {
  AlertTriangle,
  CreditCard,
  Eye,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import LoadingState from '../../../../components/LoadingState';
import Pagination from '../../../../components/layout/Pagination';
import {
  PaymentStatusBadge,
  RefundStatusBadge,
} from '../../../payments/components/PaymentStatusBadge';
import type {
  PaymentStatus,
  RefundStatus,
} from '../../../payments/types/payment.types';
import {
  getAdminPayments,
  getAdminPaymentSummary,
} from '../api/admin-payments.api';
import AdminPaymentDetailsDrawer from '../components/AdminPaymentDetailsDrawer';
import AdminPaymentSummaryCards from '../components/AdminPaymentSummaryCards';
import type {
  AdminPayment,
  AdminPaymentSummary,
  AdminPaymentUser,
} from '../types/admin-payment.types';

interface AdminPaymentsPageProps {
  accessToken: string;
}

type ViewTab = 'all' | 'refunds';

const DEFAULT_SUMMARY: AdminPaymentSummary = {
  totalTransactions: 0,
  paidCount: 0,
  pendingCount: 0,
  failedCount: 0,
  refundedCount: 0,
  pendingRefundRequests: 0,
  grossRevenue: 0,
  totalRefundedAmount: 0,
  netRevenue: 0,
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatUserName(user: AdminPaymentUser | null, fallbackId: string) {
  if (!user) return `#${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.email;
}

function getInitials(user: AdminPaymentUser | null): string {
  if (!user) return 'U';
  const a = user.firstName?.charAt(0) ?? '';
  const b = user.lastName?.charAt(0) ?? '';
  return (a + b || user.email?.charAt(0) || 'U').toUpperCase();
}

export default function AdminPaymentsPage({
  accessToken,
}: AdminPaymentsPageProps) {
  const [viewTab, setViewTab] = useState<ViewTab>('all');
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [summary, setSummary] = useState<AdminPaymentSummary>(DEFAULT_SUMMARY);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [refundFilter, setRefundFilter] = useState<RefundStatus | ''>('');

  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = useState('');
  const [error, setError] = useState('');

  const effectiveRefundFilter: RefundStatus | '' =
    viewTab === 'refunds' ? refundFilter || 'requested' : refundFilter;

  const currentQueryKey = `${page}|${statusFilter}|${effectiveRefundFilter}|${appliedSearch}|${refreshKey}`;
  const isLoading = loadedQueryKey !== currentQueryKey;

  useEffect(() => {
    let isActive = true;

    Promise.all([
      getAdminPayments(accessToken, {
        page,
        limit: 10,
        status: statusFilter,
        refundStatus: effectiveRefundFilter,
        search: appliedSearch,
      }),
      getAdminPaymentSummary(accessToken),
    ])
      .then(([listResult, summaryResult]) => {
        if (!isActive) return;
        setPayments(listResult.payments);
        setTotalPages(listResult.meta.totalPages);
        setSummary(summaryResult);
        setError('');
        setLoadedQueryKey(currentQueryKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load admin payments.',
        );
        setLoadedQueryKey(currentQueryKey);
      });

    return () => {
      isActive = false;
    };
  }, [
    accessToken,
    page,
    statusFilter,
    effectiveRefundFilter,
    appliedSearch,
    currentQueryKey,
  ]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleSwitchTab = (tab: ViewTab) => {
    setViewTab(tab);
    setPage(1);
    if (tab === 'refunds') {
      setStatusFilter('');
      setRefundFilter('requested');
    } else {
      setRefundFilter('');
    }
  };

  const handleResetFilters = () => {
    setViewTab('all');
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setRefundFilter('');
    setPage(1);
  };

  const hasFilters = Boolean(
    appliedSearch || statusFilter || refundFilter || viewTab === 'refunds',
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C37DF5]/30 bg-[#C37DF5]/15 text-[#C37DF5]">
          <ShieldCheck size={18} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Payment Management
          </h1>
          <p className="text-xs text-[#929bad]">
            Audit Razorpay transactions, monitor revenue metrics, and process
            passenger refund requests.
          </p>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <AdminPaymentSummaryCards summary={summary} />

      {/* View Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleSwitchTab('all')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            viewTab === 'all'
              ? 'border-[#C37DF5]/40 bg-[#C37DF5]/15 text-[#C37DF5]'
              : 'border-[#263044] bg-[#111722] text-[#A7B0C0] hover:text-white'
          }`}
        >
          <CreditCard size={14} />
          All Payments ({summary.totalTransactions})
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTab('refunds')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            viewTab === 'refunds'
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-[#263044] bg-[#111722] text-[#A7B0C0] hover:text-white'
          }`}
        >
          <RotateCcw size={14} />
          Refund Queue
          {summary.pendingRefundRequests > 0 && (
            <span className="rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-200">
              {summary.pendingRefundRequests}
            </span>
          )}
        </button>
      </div>

      {/* Search & Filter Bar */}
      <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#263044] bg-[#111722] p-3.5">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex min-w-[220px] flex-1 items-center"
        >
          <Search
            size={14}
            className="pointer-events-none absolute left-3 text-[#707B8F]"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search receipt, Razorpay order/payment ID, refund ID, or corridor..."
            className="w-full rounded-xl border border-[#263044] bg-[#080b12] py-2 pl-9 pr-8 text-xs text-white placeholder-[#707B8F] focus:border-[#C37DF5] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setAppliedSearch('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 cursor-pointer text-[#707B8F] hover:text-white"
            >
              <X size={13} />
            </button>
          )}
        </form>

        <select
          aria-label="Filter by payment status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as PaymentStatus | '');
            setPage(1);
          }}
          className="rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs text-slate-200 focus:border-[#C37DF5] focus:outline-none"
        >
          <option value="">Payment Status: All</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>

        <select
          aria-label="Filter by refund status"
          value={effectiveRefundFilter}
          onChange={(e) => {
            const val = e.target.value as RefundStatus | '';
            setRefundFilter(val);
            if (!val && viewTab === 'refunds') setViewTab('all');
            setPage(1);
          }}
          className="rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs text-slate-200 focus:border-[#C37DF5] focus:outline-none"
        >
          <option value="">Refund Status: All</option>
          <option value="requested">Requested</option>
          <option value="processed">Processed</option>
          <option value="rejected">Rejected</option>
          <option value="failed">Failed</option>
          <option value="none">None</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="cursor-pointer rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs font-medium text-[#A7B0C0] transition hover:text-white"
          >
            Reset
          </button>
        )}
      </section>

      {/* Ledger Table */}
      <section className="overflow-hidden rounded-2xl border border-[#263044] bg-[#111722]">
        {isLoading ? (
          <div className="p-8">
            <LoadingState message="Loading payment transactions..." />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertTriangle size={24} className="mx-auto text-rose-400" />
            <p className="mt-2 text-xs text-rose-300">{error}</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center">
            <CreditCard size={28} className="mx-auto text-[#707B8F]" />
            <p className="mt-2 text-sm font-semibold text-white">
              No payment records found
            </p>
            <p className="mt-1 text-xs text-[#929bad]">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#263044] bg-[#0a0e17] text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                  <th className="px-4 py-3">Payment &amp; Booking</th>
                  <th className="px-4 py-3">Passenger</th>
                  <th className="px-4 py-3">Ride &amp; Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#263044]/70">
                {payments.map((item) => {
                  const needsRefundAction =
                    item.status === 'paid' &&
                    item.refund.status === 'requested';

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedPaymentId(item.id)}
                      className={`cursor-pointer transition hover:bg-[#171f30]/70 ${
                        needsRefundAction ? 'bg-amber-500/[0.04]' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-mono font-bold text-white">
                          #PAY-{item.id.slice(-6).toUpperCase()}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#707B8F]">
                          #BK-{item.bookingId.slice(-6).toUpperCase()} ·{' '}
                          {item.routeSnapshot.seatsBooked} seat
                          {item.routeSnapshot.seatsBooked > 1 ? 's' : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C37DF5]/25 bg-[#C37DF5]/10 text-[10px] font-bold text-[#C37DF5]">
                            {getInitials(item.passenger)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">
                              {formatUserName(item.passenger, item.passengerId)}
                            </p>
                            {item.passenger?.email && (
                              <p className="truncate text-[10px] text-[#707B8F]">
                                {item.passenger.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-200">
                          {item.routeSnapshot.originName.split(',')[0]} →{' '}
                          {item.routeSnapshot.destinationName.split(',')[0]}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#707B8F]">
                          {formatDateTime(item.paidAt ?? item.createdAt)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-mono font-bold text-white">
                          ₹{item.amount.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] uppercase text-[#707B8F]">
                          {item.provider}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <PaymentStatusBadge status={item.status} />
                          <RefundStatusBadge status={item.refund.status} />
                        </div>
                      </td>

                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedPaymentId(item.id)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            needsRefundAction
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                              : 'border-[#C37DF5]/35 bg-[#C37DF5]/10 text-[#C37DF5] hover:bg-[#C37DF5]/20 hover:text-white'
                          }`}
                        >
                          <Eye size={13} />
                          {needsRefundAction ? 'Review Refund' : 'View Details'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!isLoading && !error && totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Payment & Refund Details Drawer */}
      <AdminPaymentDetailsDrawer
        paymentId={selectedPaymentId}
        accessToken={accessToken}
        onClose={() => setSelectedPaymentId(null)}
        onUpdated={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
