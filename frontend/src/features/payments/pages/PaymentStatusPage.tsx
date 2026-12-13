import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  ExternalLink,
  IndianRupee,
  Receipt,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import LoadingState from '../../../components/LoadingState';
import { getBookingPayment } from '../api/payment.api';
import {
  PaymentStatusBadge,
  RefundStatusBadge,
} from '../components/PaymentStatusBadge';
import type { Payment } from '../types/payment.types';

interface PaymentStatusLocationState {
  payment?: Payment;
  errorMessage?: string;
  bookingId?: string;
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

export default function PaymentStatusPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const state = location.state as PaymentStatusLocationState | null;
  const bookingIdParam =
    searchParams.get('bookingId') || state?.bookingId || '';

  const [payment, setPayment] = useState<Payment | null>(
    state?.payment ?? null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    !state?.payment && Boolean(bookingIdParam),
  );
  const [errorMessage, setErrorMessage] = useState<string>(
    state?.errorMessage ?? '',
  );

  useEffect(() => {
    if (state?.payment || !bookingIdParam) return;

    let isActive = true;

    async function fetchPayment() {
      try {
        const result = await getBookingPayment(bookingIdParam);
        if (!isActive) return;
        setPayment(result);
        if (!result) {
          setErrorMessage('No payment record found for this booking yet.');
        }
      } catch (err: unknown) {
        if (!isActive) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to fetch payment status.',
        );
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void fetchPayment();

    return () => {
      isActive = false;
    };
  }, [bookingIdParam, state?.payment]);

  if (isLoading) {
    return <LoadingState message="Checking payment status..." />;
  }

  if (!payment) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-12 text-center text-white">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-400">
          <AlertCircle size={28} />
        </div>
        <h1 className="text-xl font-bold">Payment Not Completed</h1>
        <p className="text-xs text-[#929bad]">
          {errorMessage || 'We could not locate a completed payment record.'}
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {bookingIdParam && (
            <button
              type="button"
              onClick={() => navigate(`/bookings/${bookingIdParam}`)}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-[#36e0c0] to-[#2bc2a1] px-5 py-2.5 text-xs font-bold text-black transition hover:opacity-90"
            >
              Return to Booking &amp; Retry
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/payments')}
            className="cursor-pointer rounded-xl border border-[#252e3e] bg-[#111722] px-5 py-2.5 text-xs font-semibold text-[#c7cddd] transition hover:text-white"
          >
            View Payment History
          </button>
        </div>
      </div>
    );
  }

  const isPaid = payment.status === 'paid';
  const isRefunded = payment.status === 'refunded';
  const isFailed = payment.status === 'failed';

  const HeaderIcon = isPaid
    ? CheckCircle2
    : isRefunded
      ? RotateCcw
      : isFailed
        ? XCircle
        : Clock3;

  const iconWrapperClass = isPaid
    ? 'border-[#36e0c0]/30 bg-[#36e0c0]/15 text-[#36e0c0]'
    : isRefunded
      ? 'border-purple-500/30 bg-purple-500/15 text-purple-300'
      : isFailed
        ? 'border-red-500/30 bg-red-500/15 text-red-400'
        : 'border-amber-500/30 bg-amber-500/15 text-amber-300';

  const heading = isPaid
    ? 'Payment Confirmed!'
    : isRefunded
      ? 'Payment Refunded'
      : isFailed
        ? 'Payment Failed'
        : 'Payment Pending';

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-16 font-sans text-white">
      <button
        type="button"
        onClick={() => navigate('/payments')}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#929bad] transition hover:text-white"
      >
        <ArrowLeft size={15} />
        Back to Payment History
      </button>

      {/* Status Header */}
      <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-6 text-center shadow-xl">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full border ${iconWrapperClass}`}
        >
          <HeaderIcon size={28} />
        </div>

        <h1 className="mt-4 text-2xl font-bold">{heading}</h1>
        <p className="mt-1 text-xs text-[#929bad]">
          {isPaid
            ? 'Your seat payment has been verified with Razorpay.'
            : isRefunded
              ? 'Your refund has been processed back to your original payment method.'
              : isFailed
                ? payment.failureReason ||
                  'Verification failed. Please retry from your booking.'
                : 'Awaiting gateway confirmation.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <PaymentStatusBadge status={payment.status} />
          <RefundStatusBadge status={payment.refund.status} />
        </div>

        <div className="mt-5 inline-flex items-center gap-1 rounded-2xl border border-[#252e3e] bg-[#080b12] px-5 py-3 text-2xl font-bold text-[#36e0c0]">
          <IndianRupee size={20} />
          {payment.amount.toLocaleString('en-IN')}
          <span className="ml-1 text-xs font-medium text-[#929bad]">
            {payment.currency}
          </span>
        </div>
      </section>

      {/* Receipt Details */}
      <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-6 shadow-xl">
        <div className="flex items-center gap-2 border-b border-[#252e3e] pb-3">
          <Receipt size={16} className="text-[#8b78ff]" />
          <h2 className="text-sm font-semibold">Transaction Receipt</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
            <p className="text-[10px] uppercase text-[#929bad]">Route</p>
            <p className="mt-1 font-semibold text-white">
              {payment.routeSnapshot.originName} →{' '}
              {payment.routeSnapshot.destinationName}
            </p>
          </div>

          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
            <p className="text-[10px] uppercase text-[#929bad]">
              Departure &amp; Seats
            </p>
            <p className="mt-1 font-semibold text-white">
              {formatDateTime(payment.routeSnapshot.departureTime)} ·{' '}
              {payment.routeSnapshot.seatsBooked} seat
              {payment.routeSnapshot.seatsBooked > 1 ? 's' : ''}
            </p>
          </div>

          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
            <p className="text-[10px] uppercase text-[#929bad]">Receipt ID</p>
            <p className="mt-1 font-mono text-white">{payment.receipt}</p>
          </div>

          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
            <p className="text-[10px] uppercase text-[#929bad]">
              Razorpay Order ID
            </p>
            <p className="mt-1 break-all font-mono text-white">
              {payment.gatewayOrderId}
            </p>
          </div>

          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
            <p className="text-[10px] uppercase text-[#929bad]">
              Razorpay Payment ID
            </p>
            <p className="mt-1 break-all font-mono text-white">
              {payment.gatewayPaymentId || '—'}
            </p>
          </div>

          <div className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
            <p className="text-[10px] uppercase text-[#929bad]">Paid At</p>
            <p className="mt-1 text-white">{formatDateTime(payment.paidAt)}</p>
          </div>
        </div>

        {payment.refund.status !== 'none' && (
          <div className="rounded-xl border border-purple-500/25 bg-purple-500/5 p-4 text-xs">
            <p className="font-semibold text-purple-300">Refund Details</p>
            <div className="mt-2 grid grid-cols-1 gap-2 text-[#c7cddd] sm:grid-cols-2">
              <p>
                Refund Amount:{' '}
                <strong className="text-white">
                  ₹{payment.refund.amount.toLocaleString('en-IN')}
                </strong>
              </p>
              <p>
                Gateway Refund ID:{' '}
                <span className="font-mono text-white">
                  {payment.refund.gatewayRefundId || 'Pending'}
                </span>
              </p>
              {payment.refund.reason && (
                <p className="sm:col-span-2">
                  Reason:{' '}
                  <span className="text-white">{payment.refund.reason}</span>
                </p>
              )}
              {payment.refund.adminNote && (
                <p className="sm:col-span-2">
                  Admin Note:{' '}
                  <span className="text-white">{payment.refund.adminNote}</span>
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-[11px] text-[#929bad]">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#36e0c0]" />
          <span>
            Verified server-side with Razorpay HMAC-SHA256 signature validation.
          </span>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate(`/bookings/${payment.bookingId}`)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
        >
          <ExternalLink size={14} />
          View Booking Details
        </button>

        <button
          type="button"
          onClick={() => navigate('/payments')}
          className="cursor-pointer rounded-xl border border-[#252e3e] bg-[#111722] px-5 py-2.5 text-xs font-semibold text-[#c7cddd] transition hover:text-white"
        >
          Go to Payment History
        </button>
      </div>
    </div>
  );
}
