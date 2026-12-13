import { CreditCard, LoaderCircle, RotateCcw } from 'lucide-react';
import type { Payment } from '../types/payment.types';
import { RefundStatusBadge } from './PaymentStatusBadge';

interface BookingPaymentSummaryCardProps {
  payment: Payment | null;
  totalPrice: number;
  canPay: boolean;
  canRequestRefund: boolean;
  isPaying: boolean;
  onPayNow: () => void;
  onRequestRefund: () => void;
}

function formatDateTime(value: string | null): string {
  if (!value) return '—';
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

export default function BookingPaymentSummaryCard({
  payment,
  totalPrice,
  canPay,
  canRequestRefund,
  isPaying,
  onPayNow,
  onRequestRefund,
}: BookingPaymentSummaryCardProps) {
  if (!payment && !canPay && !canRequestRefund) {
    return null;
  }

  return (
    <div className="space-y-3">
      {payment && (
        <div className="space-y-2 rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#929bad]">Receipt</span>
            <span className="truncate font-mono text-white">
              {payment.receipt}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#929bad]">Order ID</span>
            <span className="truncate font-mono text-[11px] text-[#c7cddd]">
              {payment.gatewayOrderId}
            </span>
          </div>

          {payment.gatewayPaymentId && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#929bad]">Payment ID</span>
              <span className="truncate font-mono text-[11px] text-[#36e0c0]">
                {payment.gatewayPaymentId}
              </span>
            </div>
          )}

          {payment.paidAt && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#929bad]">Paid At</span>
              <span className="text-[#c7cddd]">
                {formatDateTime(payment.paidAt)}
              </span>
            </div>
          )}

          {payment.status === 'failed' && payment.failureReason && (
            <p className="border-t border-[#252e3e] pt-2 text-[11px] text-red-300">
              Reason: {payment.failureReason}
            </p>
          )}

          {payment.refund.status !== 'none' && (
            <div className="space-y-1.5 border-t border-[#252e3e] pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[#929bad]">Refund Status</span>
                <RefundStatusBadge status={payment.refund.status} />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#929bad]">Refund Amount</span>
                <span className="font-semibold text-white">
                  ₹{payment.refund.amount.toLocaleString('en-IN')}
                </span>
              </div>

              {payment.refund.gatewayRefundId && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#929bad]">Refund ID</span>
                  <span className="truncate font-mono text-[11px] text-purple-300">
                    {payment.refund.gatewayRefundId}
                  </span>
                </div>
              )}

              {payment.refund.reason && (
                <p className="text-[11px] text-[#c7cddd]">
                  Reason: {payment.refund.reason}
                </p>
              )}

              {payment.refund.adminNote && (
                <p className="text-[11px] text-[#929bad]">
                  Admin Note: {payment.refund.adminNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {canPay && (
        <button
          type="button"
          disabled={isPaying}
          onClick={onPayNow}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#36e0c0] to-[#2bc2a1] px-4 py-2.5 text-xs font-bold text-black shadow-md transition hover:opacity-90 disabled:opacity-50"
        >
          {isPaying ? (
            <LoaderCircle size={14} className="animate-spin" />
          ) : (
            <CreditCard size={14} />
          )}
          {isPaying
            ? 'Opening Razorpay Checkout...'
            : `Pay Now (₹${totalPrice.toLocaleString('en-IN')})`}
        </button>
      )}

      {canRequestRefund && (
        <button
          type="button"
          onClick={onRequestRefund}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
        >
          <RotateCcw size={13} />
          Request Refund
        </button>
      )}
    </div>
  );
}
