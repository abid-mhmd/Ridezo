import { useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiRotateCcw,
} from 'react-icons/fi';

import Pagination from '../../../../components/layout/Pagination';
import UserAvatar from '../../../../components/UserAvatar';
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
import AdminSummaryCard from '../../components/common/AdminSummaryCard';
import AdminTableContainer from '../../components/common/AdminTableContainer';
import {
  getAdminPayments,
  getAdminPaymentSummary,
} from '../api/admin-payments.api';
import AdminPaymentDetailsModal from '../components/AdminPaymentDetailsModal';
import type {
  AdminPayment,
  AdminPaymentSummary,
  AdminPaymentUser,
} from '../types/admin-payment.types';

interface AdminPaymentsPageProps {
  accessToken: string;
}

const PAGE_SIZE = 10;

const filterSelectClass =
  'rounded-xl border border-[#263044] bg-[#080B12] px-3 py-2 text-xs text-[#F8FAFC] outline-none transition focus:border-[#C37DF5]/50';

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

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function formatUserName(
  user: AdminPaymentUser | null,
  fallbackId: string,
): string {
  if (!user) return `#${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.email;
}

export default function AdminPaymentsPage({
  accessToken,
}: AdminPaymentsPageProps) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [refundFilter, setRefundFilter] = useState<RefundStatus | ''>('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );

  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [summary, setSummary] = useState<AdminPaymentSummary>(DEFAULT_SUMMARY);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState('');

  const queryKey = `${page}|${search}|${statusFilter}|${refundFilter}|${refreshKey}`;
  const isLoading = loadedKey !== queryKey;
  const isInitialLoading = isLoading && !loadedKey;

  useEffect(() => {
    let isActive = true;

    Promise.all([
      getAdminPayments(accessToken, {
        page,
        limit: PAGE_SIZE,
        ...(search ? { search } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(refundFilter ? { refundStatus: refundFilter } : {}),
      }),
      getAdminPaymentSummary(accessToken),
    ])
      .then(([listResult, summaryResult]) => {
        if (!isActive) return;
        setPayments(listResult.payments);
        setTotal(listResult.meta.total);
        setTotalPages(Math.max(1, listResult.meta.totalPages));
        setSummary(summaryResult);
        setError('');
        setLoadedKey(queryKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load payments. Please try again.',
        );
        setLoadedKey(queryKey);
      });

    return () => {
      isActive = false;
    };
  }, [accessToken, page, search, statusFilter, refundFilter, queryKey]);

  const hasActiveFilters =
    Boolean(search) ||
    Boolean(searchInput) ||
    Boolean(statusFilter) ||
    Boolean(refundFilter);

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatusFilter('');
    setRefundFilter('');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-6 font-sans lg:p-8">
      <AdminPageHeader
        title="Payments & Refunds"
        description="Monitor booking payments, revenue metrics, and process passenger refund requests."
      />

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminSummaryCard
          title="Pending payments"
          value={
            isInitialLoading
              ? '—'
              : summary.pendingCount.toLocaleString('en-IN')
          }
          description={`${summary.totalTransactions.toLocaleString('en-IN')} total orders logged`}
          icon={<FiClock size={18} />}
          iconClassName="bg-amber-500/10 text-amber-400"
        />

        <AdminSummaryCard
          title="Successful payments"
          value={
            isInitialLoading ? '—' : summary.paidCount.toLocaleString('en-IN')
          }
          description={`${formatInr(summary.grossRevenue)} gross · ${formatInr(summary.netRevenue)} net`}
          icon={<FiCheckCircle size={18} />}
          iconClassName="bg-[#34D399]/10 text-[#34D399]"
        />

        <AdminSummaryCard
          title="Failed payments"
          value={
            isInitialLoading ? '—' : summary.failedCount.toLocaleString('en-IN')
          }
          description="Signature mismatch or gateway timeout"
          icon={<FiAlertCircle size={18} />}
          iconClassName="bg-red-500/10 text-red-400"
        />

        <AdminSummaryCard
          title="Refunds & requests"
          value={
            isInitialLoading
              ? '—'
              : (
                  summary.pendingRefundRequests + summary.refundedCount
                ).toLocaleString('en-IN')
          }
          description={`${summary.pendingRefundRequests} pending · ${summary.refundedCount} processed (${formatInr(summary.totalRefundedAmount)})`}
          icon={<FiRotateCcw size={18} />}
          iconClassName="bg-[#C37DF5]/10 text-[#C37DF5]"
        />
      </div>

      {/* Payments table */}
      <AdminTableContainer
        title="Platform payments"
        description="Search transactions or filter by payment and refund status."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AdminSearchBar
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={handleSearch}
              placeholder="Search receipt, order ID, or route..."
            />

            <select
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as PaymentStatus | '');
                setPage(1);
              }}
              className={filterSelectClass}
            >
              <option value="">All payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>

            <select
              aria-label="Filter by refund status"
              value={refundFilter}
              onChange={(e) => {
                setRefundFilter(e.target.value as RefundStatus | '');
                setPage(1);
              }}
              className={filterSelectClass}
            >
              <option value="">All refunds</option>
              <option value="requested">Refund requested</option>
              <option value="processed">Refund processed</option>
              <option value="rejected">Refund rejected</option>
              <option value="failed">Refund failed</option>
              <option value="none">No refund</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer rounded-xl border border-[#263044] bg-[#080B12] px-3.5 py-2 text-xs font-semibold text-[#A7B0C0] transition hover:border-[#C37DF5]/40 hover:text-[#F8FAFC]"
              >
                Reset
              </button>
            )}
          </div>
        }
        footer={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-[#707B8F]">
              {isLoading
                ? 'Loading results...'
                : total === 0
                  ? 'No payments to display'
                  : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                      (page - 1) * PAGE_SIZE + payments.length,
                      total,
                    )} of ${total} payments`}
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

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#06080D]">
              <tr className="border-b border-[#263044] text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                <th className="px-6 py-3.5">Payment</th>
                <th className="px-6 py-3.5">Passenger</th>
                <th className="px-6 py-3.5">Route</th>
                <th className="px-6 py-3.5">Amount</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#263044]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <div className="inline-flex items-center gap-3 text-xs text-[#A7B0C0]">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#C37DF5]/30 border-t-[#C37DF5]" />
                      Loading payments...
                    </div>
                  </td>
                </tr>
              ) : !error && payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <p className="text-xs font-medium text-[#F8FAFC]">
                      No payments found
                    </p>
                    <p className="mt-1 text-[11px] text-[#A7B0C0]">
                      Try another search query or filter.
                    </p>
                  </td>
                </tr>
              ) : (
                payments.map((item) => {
                  const needsReview =
                    item.status === 'paid' &&
                    item.refund.status === 'requested';

                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-white/[0.01]"
                    >
                      {/* Payment */}
                      <td className="px-6 py-3.5">
                        <p className="whitespace-nowrap font-mono text-xs font-medium text-[#F8FAFC]">
                          #PAY-{item.id.slice(-6).toUpperCase()}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#707B8F]">
                          {formatDate(item.paidAt ?? item.createdAt)}
                        </p>
                      </td>

                      {/* Passenger */}
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            firstName={item.passenger?.firstName ?? 'U'}
                            lastName={item.passenger?.lastName ?? ''}
                          />
                          <div className="min-w-0">
                            <p className="whitespace-nowrap text-xs font-medium text-[#F8FAFC]">
                              {formatUserName(item.passenger, item.passengerId)}
                            </p>
                            <p className="mt-0.5 truncate text-[10px] text-[#707B8F]">
                              {item.passenger?.email || '—'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Route */}
                      <td className="px-6 py-3.5">
                        <p className="whitespace-nowrap text-xs font-medium text-[#F8FAFC]">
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
                      <td className="whitespace-nowrap px-6 py-3.5">
                        <p className="font-mono text-xs font-semibold text-[#F8FAFC]">
                          ₹{item.amount.toLocaleString('en-IN')}
                        </p>
                        <p className="mt-0.5 text-[10px] uppercase text-[#707B8F]">
                          {item.provider}
                        </p>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PaymentStatusBadge status={item.status} />
                          <RefundStatusBadge status={item.refund.status} />
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="whitespace-nowrap px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedPaymentId(item.id)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            needsReview
                              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                              : 'border-[#263044] bg-[#080B12] text-[#C37DF5] hover:bg-[#C37DF5]/10'
                          }`}
                        >
                          <FiEye size={13} />
                          {needsReview ? 'Review' : 'View'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </AdminTableContainer>

      <AdminPaymentDetailsModal
        accessToken={accessToken}
        paymentId={selectedPaymentId}
        onClose={() => setSelectedPaymentId(null)}
        onUpdated={() => setRefreshKey((prev) => prev + 1)}
      />
    </div>
  );
}
