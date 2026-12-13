import { AlertCircle, CheckCircle2, Clock3, RotateCcw } from 'lucide-react';
import AdminSummaryCard from '../../components/common/AdminSummaryCard';
import type { AdminPaymentSummary } from '../types/admin-payment.types';

interface AdminPaymentSummaryCardsProps {
  summary: AdminPaymentSummary;
  isInitialLoading?: boolean;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export default function AdminPaymentSummaryCards({
  summary,
  isInitialLoading = false,
}: AdminPaymentSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <AdminSummaryCard
        title="Pending payments"
        value={
          isInitialLoading ? '—' : summary.pendingCount.toLocaleString('en-IN')
        }
        description={`${summary.totalTransactions.toLocaleString('en-IN')} total orders logged`}
        icon={<Clock3 size={18} />}
        iconClassName="bg-amber-500/10 text-amber-400"
      />

      <AdminSummaryCard
        title="Successful payments"
        value={
          isInitialLoading ? '—' : summary.paidCount.toLocaleString('en-IN')
        }
        description={`${formatInr(summary.grossRevenue)} gross · ${formatInr(summary.netRevenue)} net`}
        icon={<CheckCircle2 size={18} />}
        iconClassName="bg-[#34D399]/10 text-[#34D399]"
      />

      <AdminSummaryCard
        title="Failed payments"
        value={
          isInitialLoading ? '—' : summary.failedCount.toLocaleString('en-IN')
        }
        description="Signature mismatch or gateway timeout"
        icon={<AlertCircle size={18} />}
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
        icon={<RotateCcw size={18} />}
        iconClassName="bg-[#C37DF5]/10 text-[#C37DF5]"
      />
    </div>
  );
}
