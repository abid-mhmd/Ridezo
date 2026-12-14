import type { PaymentStatus, RefundStatus } from '../types/payment.types';

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: 'Pending',
    classes: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  },
  paid: {
    label: 'Paid',
    classes: 'border-[#36e0c0]/25 bg-[#36e0c0]/10 text-[#36e0c0]',
  },
  failed: {
    label: 'Failed',
    classes: 'border-red-500/25 bg-red-500/10 text-red-300',
  },
  refunded: {
    label: 'Refunded',
    classes: 'border-purple-500/25 bg-purple-500/10 text-purple-300',
  },
};

const REFUND_STATUS_STYLES: Record<
  Exclude<RefundStatus, 'none'>,
  { label: string; classes: string }
> = {
  requested: {
    label: 'Refund Requested',
    classes: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  },
  processed: {
    label: 'Refund Processed',
    classes: 'border-purple-500/25 bg-purple-500/10 text-purple-300',
  },
  rejected: {
    label: 'Refund Rejected',
    classes: 'border-red-500/25 bg-red-500/10 text-red-300',
  },
  failed: {
    label: 'Refund Failed',
    classes: 'border-red-500/25 bg-red-500/10 text-red-300',
  },
};

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
}

export function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
  const style = PAYMENT_STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.classes}`}
    >
      {style.label}
    </span>
  );
}

interface RefundStatusBadgeProps {
  status: RefundStatus;
}

export function RefundStatusBadge({ status }: RefundStatusBadgeProps) {
  if (status === 'none') return null;

  const style = REFUND_STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.classes}`}
    >
      {style.label}
    </span>
  );
}
