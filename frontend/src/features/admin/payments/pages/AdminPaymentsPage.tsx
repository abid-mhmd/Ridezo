import { useEffect, useState } from 'react';
import { CreditCard, Download, Eye, RefreshCw, RotateCcw } from 'lucide-react';

import EmptyState from '../../../../components/EmptyState';
import LoadingState from '../../../../components/LoadingState';
import UserAvatar from '../../../../components/UserAvatar';
import Pagination from '../../../../components/layout/Pagination';
import {
  PaymentStatusBadge,
  RefundStatusBadge,
} from '../../../payments/components/PaymentStatusBadge';
import type {
  PaymentStatus,
  RefundStatus,
} from '../../../payments/types/payment.types';
import AdminPageHeader from '../../components/common/AdminPageHeader';
import AdminSearchBar from '../../components/common/AdminSearchBar';
import AdminTableContainer from '../../components/common/AdminTableContainer';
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

const PAGE_SIZE = 10;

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
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatUserName(user: AdminPaymentUser | null, fallbackId: string) {
  if (!user) return `#${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.email;
}

function exportPaymentsCsv(payments: AdminPayment[]) {
  const headers = [
    'Payment ID',
    'Receipt',
    'Booking ID',
    'Passenger',
    'Route',
    'Amount (INR)',
    'Status',
    'Refund Status',
    'Gateway Order ID',
    'Gateway Payment ID',
    'Gateway Refund ID',
    'Created At',
  ];

  const escapeCell = (val: string | number | null | undefined) =>
    `"${String(val ?? '').replaceAll('"', '""')}"`;

  const rows = payments.map((p) => [
    p.id,
    p.receipt,
    p.bookingId,
    formatUserName(p.passenger, p.passengerId),
    `${p.routeSnapshot.originName} -> ${p.routeSnapshot.destinationName}`,
    p.amount,
    p.status,
    p.refund.status,
    p.gatewayOrderId,
    p.gatewayPaymentId ?? '',
    p.refund.gatewayRefundId ?? '',
    p.createdAt,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ridezo-payments-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminPaymentsPage({
  accessToken,
}: AdminPaymentsPageProps) {
  const [viewTab, setViewTab] = useState<ViewTab>('all');
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [summary, setSummary] = useState<AdminPaymentSummary>(DEFAULT_SUMMARY);
  const [page, setPage] = useState(1);
  const [totalPayments, setTotalPayments] = useState(0);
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
  const isInitialLoading = loadedQueryKey === '';

  useEffect(() => {
    let isActive = true;

    Promise.all([
      getAdminPayments(accessToken, {
        page,
        limit: PAGE_SIZE,
        status: statusFilter,
        refundStatus: effectiveRefundFilter,
        search: appliedSearch || undefined,
      }),
      getAdminPaymentSummary(accessToken),
    ])
      .then(([listResult, summaryResult]) => {
        if (!isActive) return;
        setPayments(listResult.payments);
        setTotalPayments(listResult.meta.total);
        setTotalPages(listResult.meta.totalPages);
        setSummary(summaryResult);
        setError('');
        setLoadedQueryKey(currentQueryKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load payment records. Please try again.',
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

  const handleSearch = () => {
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

  const handleClearFilters = () => {
    setViewTab('all');
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setRefundFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    appliedSearch || statusFilter || refundFilter || viewTab === 'refunds',
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-6 font-sans lg:p-8">
      <AdminPageHeader
        title="Payments & Refunds"
        description="Monitor Razorpay booking transactions, track revenue totals, and process passenger refund requests."
      />

      {/* Summary Cards */}
      <AdminPaymentSummaryCards
        summary={summary}
        isInitialLoading={isInitialLoading}
      />

      {/* View Mode Tabs & Ledger Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSwitchTab('all')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              viewTab === 'all'
                ? 'border-[#C37DF5]/40 bg-[#C37DF5]/15 text-[#C37DF5]'
                : 'border-[#263044] bg-[#111722] text-[#A7B0C0] hover:text-[#F8FAFC]'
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
                : 'border-[#263044] bg-[#111722] text-[#A7B0C0] hover:text-[#F8FAFC]'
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#263044] bg-[#111722] px-3.5 py-2 text-xs font-semibold text-[#A7B0C0] transition hover:border-[#C37DF5]/40 hover:text-[#F8FAFC]"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Sync Ledger
          </button>

          <button
            type="button"
            disabled={payments.length === 0}
            onClick={() => exportPaymentsCsv(payments)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#263044] bg-[#111722] px-3.5 py-2 text-xs font-semibold text-[#A7B0C0] transition hover:border-[#34D399]/40 hover:text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={13} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Reusable Admin Payments Table */}
      <AdminTableContainer
        title={
          viewTab === 'refunds' ? 'Refund requests' : 'Payment transactions'
        }
        description={
          viewTab === 'refunds'
            ? 'Review passenger refund requests and execute Razorpay reversals.'
            : 'Inspect Razorpay orders, verified payments, corridors, and refund states.'
        }
        actions={
          <>
            <AdminSearchBar
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={handleSearch}
              placeholder="Search receipt, order/payment ID, or route..."
            />

            <select
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as PaymentStatus | '');
                setPage(1);
              }}
              className="rounded-xl border border-[#263044] bg-[#080B12] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#C37DF5]/60 focus:outline-none"
            >
              <option value="">All payment statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>

            <select
              aria-label="Filter by refund status"
              value={effectiveRefundFilter}
              onChange={(event) => {
                const value = event.target.value as RefundStatus | '';
                setRefundFilter(value);
                if (!value && viewTab === 'refunds') setViewTab('all');
                setPage(1);
              }}
              className="rounded-xl border border-[#263044] bg-[#080B12] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#C37DF5]/60 focus:outline-none"
            >
              <option value="">All refund statuses</option>
              <option value="requested">Requested</option>
              <option value="processed">Processed</option>
              <option value="rejected">Rejected</option>
              <option value="failed">Failed</option>
              <option value="none">None</option>
            </select>

            {(searchInput || hasActiveFilters) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="cursor-pointer rounded-xl border border-[#263044] bg-[#080B12] px-4 py-2 text-xs font-semibold text-[#A7B0C0] transition hover:border-[#C37DF5]/40 hover:text-[#F8FAFC]"
              >
                Clear
              </button>
            )}
          </>
        }
        footer={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-[#707B8F]">
              {isLoading
                ? 'Loading results...'
                : hasActiveFilters
                  ? `Showing ${payments.length} matching on page ${page} (${totalPayments} total)`
                  : totalPayments === 0
                    ? 'No payments to display'
                    : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                        (page - 1) * PAGE_SIZE + payments.length,
                        totalPayments,
                      )} of ${totalPayments} payments`}
            </p>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        }
      >
        {error && (
          <div className="m-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 sm:mx-6">
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          </div>
        )}

        <table className="w-full min-w-[920px] text-left">
          <thead className="bg-[#06080D]">
            <tr className="border-b border-[#263044] text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
              <th className="px-4 py-3.5 lg:px-6">Payment &amp; Receipt</th>
              <th className="px-4 py-3.5 lg:px-6">Passenger</th>
              <th className="px-4 py-3.5 lg:px-6">Route &amp; Booking</th>
              <th className="px-4 py-3.5 lg:px-6">Amount</th>
              <th className="hidden px-4 py-3.5 xl:table-cell lg:px-6">
                Gateway Ref
              </th>
              <th className="px-4 py-3.5 lg:px-6">Status</th>
              <th className="hidden px-4 py-3.5 sm:table-cell lg:px-6">
                Timestamp
              </th>
              <th className="px-4 py-3.5 text-right lg:px-6">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#263044]">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-6 py-14 text-center">
                  <LoadingState />
                </td>
              </tr>
            ) : !error && payments.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10">
                  <EmptyState
                    title="No payment records found"
                    description={
                      hasActiveFilters
                        ? 'No payments match your search or filter criteria.'
                        : 'There are currently no payment transactions to display.'
                    }
                    icon={<CreditCard size={28} />}
                  />
                </td>
              </tr>
            ) : (
              payments.map((item) => {
                const needsRefundAction =
                  item.status === 'paid' && item.refund.status === 'requested';

                return (
                  <tr
                    key={item.id}
                    className={`transition hover:bg-white/[0.01] ${
                      needsRefundAction ? 'bg-amber-500/[0.03]' : ''
                    }`}
                  >
                    {/* Payment & Receipt */}
                    <td className="whitespace-nowrap px-4 py-3.5 lg:px-6">
                      <p className="font-mono text-xs font-medium text-[#F8FAFC]">
                        #PAY-{item.id.slice(-6).toUpperCase()}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#707B8F]">
                        {item.receipt}
                      </p>
                    </td>

                    {/* Passenger */}
                    <td className="min-w-0 px-4 py-3.5 lg:px-6">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar
                          firstName={item.passenger?.firstName}
                          lastName={item.passenger?.lastName}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#F8FAFC]">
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

                    {/* Route & Booking */}
                    <td className="min-w-0 px-4 py-3.5 lg:px-6">
                      <p className="truncate text-xs font-medium text-[#F8FAFC]">
                        {item.routeSnapshot.originName.split(',')[0]} →{' '}
                        {item.routeSnapshot.destinationName.split(',')[0]}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#707B8F]">
                        #BK-{item.bookingId.slice(-6).toUpperCase()} ·{' '}
                        {item.routeSnapshot.seatsBooked} seat
                        {item.routeSnapshot.seatsBooked > 1 ? 's' : ''}
                      </p>
                    </td>

                    {/* Amount */}
                    <td className="whitespace-nowrap px-4 py-3.5 lg:px-6">
                      <p className="font-mono text-xs font-semibold text-[#F8FAFC]">
                        ₹{item.amount.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#707B8F]">
                        {item.currency}
                      </p>
                    </td>

                    {/* Gateway Ref */}
                    <td className="hidden px-4 py-3.5 xl:table-cell lg:px-6">
                      <p className="text-xs capitalize text-[#F8FAFC]">
                        {item.provider}
                      </p>
                      <p className="mt-0.5 max-w-[140px] truncate font-mono text-[10px] text-[#707B8F]">
                        {item.gatewayPaymentId || item.gatewayOrderId}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 lg:px-6">
                      <div className="flex flex-col items-start gap-1">
                        <PaymentStatusBadge status={item.status} />
                        <RefundStatusBadge status={item.refund.status} />
                      </div>
                    </td>

                    {/* Timestamp */}
                    <td className="hidden whitespace-nowrap px-4 py-3.5 text-xs text-[#A7B0C0] sm:table-cell lg:px-6">
                      {formatDateTime(item.paidAt ?? item.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="whitespace-nowrap px-4 py-3.5 text-right lg:px-6">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPaymentId(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#263044] bg-[#080B12] px-3 py-1.5 text-xs font-medium text-[#C37DF5] transition hover:bg-[#C37DF5]/10"
                        >
                          <Eye size={13} />
                          View
                        </button>

                        {needsRefundAction && (
                          <button
                            type="button"
                            onClick={() => setSelectedPaymentId(item.id)}
                            className="cursor-pointer rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25"
                          >
                            Review
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </AdminTableContainer>

      <AdminPaymentDetailsDrawer
        paymentId={selectedPaymentId}
        accessToken={accessToken}
        onClose={() => setSelectedPaymentId(null)}
        onUpdated={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
