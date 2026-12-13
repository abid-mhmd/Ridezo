import { AlertCircle, CheckCircle2, Clock3, RotateCcw } from 'lucide-react';
import type { AdminPaymentSummary } from '../types/admin-payment.types';

interface AdminPaymentSummaryCardsProps {
  summary: AdminPaymentSummary;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export default function AdminPaymentSummaryCards({
  summary,
}: AdminPaymentSummaryCardsProps) {
  const cards = [
    {
      label: 'Pending Payments',
      value: summary.pendingCount,
      sub: `${summary.totalTransactions} total orders logged`,
      topBar: 'border-t-amber-400',
      iconColor: 'text-amber-400',
      Icon: Clock3,
    },
    {
      label: 'Successful Payments',
      value: summary.paidCount,
      sub: `${formatInr(summary.grossRevenue)} gross · ${formatInr(summary.netRevenue)} net`,
      topBar: 'border-t-[#36e0c0]',
      iconColor: 'text-[#36e0c0]',
      Icon: CheckCircle2,
    },
    {
      label: 'Failed Payments',
      value: summary.failedCount,
      sub: 'Signature mismatch or gateway timeout',
      topBar: 'border-t-rose-400',
      iconColor: 'text-rose-400',
      Icon: AlertCircle,
    },
    {
      label: 'Refunds & Requests',
      value: summary.pendingRefundRequests + summary.refundedCount,
      sub: `${summary.pendingRefundRequests} pending review · ${summary.refundedCount} processed (${formatInr(summary.totalRefundedAmount)})`,
      topBar: 'border-t-[#C37DF5]',
      iconColor: 'text-[#C37DF5]',
      Icon: RotateCcw,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.Icon;
        return (
          <div
            key={card.label}
            className={`rounded-2xl border border-[#263044] border-t-2 ${card.topBar} bg-[#111722] p-4 shadow-lg`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#929bad]">
                {card.label}
              </p>
              <Icon size={15} className={card.iconColor} />
            </div>

            <p className="mt-2.5 text-2xl font-bold tracking-tight text-white">
              {card.value}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#707B8F]">
              {card.sub}
            </p>
          </div>
        );
      })}
    </div>
  );
}
