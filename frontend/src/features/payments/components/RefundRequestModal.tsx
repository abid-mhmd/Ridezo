import { useState } from 'react';
import { LoaderCircle, RotateCcw, X } from 'lucide-react';
import { requestPaymentRefund } from '../api/payment.api';
import type { Payment } from '../types/payment.types';

interface RefundRequestModalProps {
  payment: Payment;
  onClose: () => void;
  onSubmitted: (updated: Payment) => void;
}

export default function RefundRequestModal({
  payment,
  onClose,
  onSubmitted,
}: RefundRequestModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();

    if (trimmed.length < 5) {
      setError('Please enter at least 5 characters explaining your reason.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const updated = await requestPaymentRefund(payment.id, {
        reason: trimmed,
      });
      onSubmitted(updated);
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit refund request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-[#252e3e] bg-[#111722] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#252e3e] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <RotateCcw size={17} />
            </div>
            <div>
              <h2 className="text-sm font-bold">Request Refund</h2>
              <p className="text-[11px] text-[#929bad]">
                Amount: ₹{payment.amount.toLocaleString('en-IN')} ·{' '}
                {payment.receipt}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg p-1 text-[#929bad] transition hover:bg-[#1b2230] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-xs">
            <p className="font-semibold text-white">
              {payment.routeSnapshot.originName} →{' '}
              {payment.routeSnapshot.destinationName}
            </p>
            <p className="mt-1 text-[11px] text-[#929bad]">
              Once submitted, our admin team will review and process your refund
              back to your original payment method.
            </p>
          </div>

          <div>
            <label
              htmlFor="refund-reason"
              className="mb-1.5 block text-xs font-medium text-[#c7cddd]"
            >
              Reason for Refund
            </label>
            <textarea
              id="refund-reason"
              rows={4}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe why you are requesting a refund (e.g., ride cancelled by driver, schedule change)..."
              className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-xs text-white placeholder-[#657086] outline-none transition focus:border-[#8b78ff]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-[#657086]">
              <span>Minimum 5 characters</span>
              <span>{reason.length}/500</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="cursor-pointer rounded-xl border border-[#252e3e] bg-[#080b12] px-4 py-2 text-xs font-medium text-[#c7cddd] transition hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting && (
                <LoaderCircle size={13} className="animate-spin" />
              )}
              {isSubmitting ? 'Submitting...' : 'Submit Refund Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
