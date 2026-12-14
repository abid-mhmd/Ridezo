import { useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiRotateCcw,
  FiSlash,
  FiX,
} from 'react-icons/fi';

import LoadingState from '../../../../components/LoadingState';
import {
  PaymentStatusBadge,
  RefundStatusBadge,
} from '../../../payments/components/PaymentStatusBadge';
import {
  getAdminPaymentDetails,
  processAdminPaymentRefund,
} from '../api/admin-payments.api';
import type {
  AdminPayment,
  AdminPaymentUser,
} from '../types/admin-payment.types';

interface AdminPaymentDetailsModalProps {
  accessToken: string;
  paymentId: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatUserName(
  user: AdminPaymentUser | null,
  fallbackId: string,
): string {
  if (!user) return `#${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.email;
}

export default function AdminPaymentDetailsModal({
  accessToken,
  paymentId,
  onClose,
  onUpdated,
}: AdminPaymentDetailsModalProps) {
  const [payment, setPayment] = useState<AdminPayment | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [error, setError] = useState('');

  const [adminNote, setAdminNote] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<
    'approve' | 'reject' | null
  >(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const requestKey = paymentId ? `${paymentId}|${retryCount}` : '';
  const isLoading = Boolean(paymentId) && loadedKey !== requestKey;

  useEffect(() => {
    if (!paymentId) return;
    let isActive = true;

    getAdminPaymentDetails(accessToken, paymentId)
      .then((data) => {
        if (!isActive) return;
        setPayment(data);
        setAdminNote(data.refund.adminNote ?? '');
        setConfirmDecision(null);
        setError('');
        setActionError('');
        setActionSuccess('');
        setLoadedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load payment details.',
        );
        setLoadedKey(requestKey);
      });

    return () => {
      isActive = false;
    };
  }, [accessToken, paymentId, requestKey]);

  useEffect(() => {
    if (!paymentId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [paymentId, onClose]);

  if (!paymentId) return null;

  const canApproveRefund =
    payment?.status === 'paid' && payment.refund.status !== 'processed';
  const canRejectRefund =
    payment?.status === 'paid' && payment.refund.status === 'requested';

  const handleConfirmDecision = async (decision: 'approve' | 'reject') => {
    if (!payment || isSubmitting) return;

    const trimmedNote = adminNote.trim();
    if (decision === 'reject' && !trimmedNote) {
      setActionError('Please enter an admin note before rejecting a refund.');
      setConfirmDecision(null);
      return;
    }

    setIsSubmitting(true);
    setActionError('');
    setActionSuccess('');

    try {
      const updated = await processAdminPaymentRefund(accessToken, payment.id, {
        decision,
        ...(trimmedNote ? { adminNote: trimmedNote } : {}),
      });
      setPayment(updated);
      setAdminNote(updated.refund.adminNote ?? '');
      setConfirmDecision(null);
      setActionSuccess(
        decision === 'approve'
          ? `Refund processed via Razorpay (${updated.refund.gatewayRefundId ?? 'Confirmed'}).`
          : 'Refund request has been rejected.',
      );
      onUpdated();
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to process refund decision.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const timeline = payment
    ? [
        {
          title: 'Order Created',
          detail: `${formatDateTime(payment.createdAt)} · ${payment.gatewayOrderId}`,
          dotClass: 'bg-[#34D399]',
        },
        ...(payment.paidAt
          ? [
              {
                title: 'Payment Verified',
                detail: `${formatDateTime(payment.paidAt)} · ${payment.gatewayPaymentId ?? '—'}`,
                dotClass: 'bg-[#34D399]',
              },
            ]
          : []),
        ...(payment.status === 'failed'
          ? [
              {
                title: 'Payment Failed',
                detail: payment.failureReason || 'Verification failed.',
                dotClass: 'bg-red-400',
              },
            ]
          : []),
        ...(payment.refund.requestedAt
          ? [
              {
                title: 'Refund Requested',
                detail: `${formatDateTime(payment.refund.requestedAt)} · ${payment.refund.reason || 'Passenger request'}`,
                dotClass: 'bg-amber-400',
              },
            ]
          : []),
        ...(payment.refund.processedAt
          ? [
              {
                title:
                  payment.refund.status === 'processed'
                    ? 'Refund Processed'
                    : payment.refund.status === 'rejected'
                      ? 'Refund Rejected'
                      : 'Refund Failed',
                detail: `${formatDateTime(payment.refund.processedAt)}${
                  payment.refund.gatewayRefundId
                    ? ` · ${payment.refund.gatewayRefundId}`
                    : ''
                }`,
                dotClass:
                  payment.refund.status === 'processed'
                    ? 'bg-[#C37DF5]'
                    : 'bg-red-400',
              },
            ]
          : []),
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Payment details"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#263044] bg-[#0B101B] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#263044] bg-[#080B12] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate font-mono text-base font-bold text-[#F8FAFC]">
                Payment #PAY-{paymentId.slice(-6).toUpperCase()}
              </h2>
              {payment && <PaymentStatusBadge status={payment.status} />}
              {payment && <RefundStatusBadge status={payment.refund.status} />}
            </div>
            {payment && (
              <p className="mt-0.5 font-mono text-[11px] text-[#707B8F]">
                Receipt: {payment.receipt} · Created{' '}
                {formatDateTime(payment.createdAt)}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg p-1.5 text-[#A7B0C0] transition hover:bg-[#111722] hover:text-[#F8FAFC]"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="dark-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
          {isLoading ? (
            <div className="py-16 text-center">
              <LoadingState message="Loading payment details..." />
            </div>
          ) : error && !payment ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5">
              <p role="alert" className="text-xs text-red-300">
                {error}
              </p>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#263044] bg-[#080B12] px-4 py-2 text-xs font-semibold text-[#F8FAFC]"
              >
                <FiRefreshCw size={13} />
                Try again
              </button>
            </div>
          ) : payment ? (
            <>
              {actionSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-[#34D399]/25 bg-[#34D399]/10 px-4 py-3 text-xs text-[#34D399]">
                  <FiCheckCircle size={15} className="shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {actionError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                  <FiAlertCircle size={15} className="shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              {/* Summary Banner Card */}
              <div className="relative overflow-hidden rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#C37DF5] via-[#D56BCF] to-[#34D399]" />

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#707B8F]">
                      {payment.provider} Transaction · Booking #BK-
                      {payment.bookingId.slice(-6).toUpperCase()}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#F8FAFC]">
                      {payment.routeSnapshot.originName} →{' '}
                      {payment.routeSnapshot.destinationName}
                    </h3>
                    <p className="mt-1 text-xs text-[#A7B0C0]">
                      Departure:{' '}
                      {formatDateTime(payment.routeSnapshot.departureTime)} ·{' '}
                      {payment.routeSnapshot.seatsBooked} seat
                      {payment.routeSnapshot.seatsBooked > 1 ? 's' : ''}
                    </p>
                  </div>

                  <div className="shrink-0 rounded-xl border border-[#263044] bg-[#080B12] px-5 py-3 text-right">
                    <p className="text-[10px] uppercase text-[#707B8F]">
                      Amount
                    </p>
                    <p className="mt-0.5 font-mono text-xl font-bold text-[#34D399]">
                      ₹{payment.amount.toLocaleString('en-IN')}{' '}
                      <span className="text-xs font-normal text-[#707B8F]">
                        {payment.currency}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Gateway Metrics Grid */}
                <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#263044] pt-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#263044] bg-[#080B12] p-3">
                    <p className="text-[10px] text-[#707B8F]">
                      Razorpay Order ID
                    </p>
                    <p className="mt-1 truncate font-mono text-xs text-[#F8FAFC]">
                      {payment.gatewayOrderId}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#263044] bg-[#080B12] p-3">
                    <p className="text-[10px] text-[#707B8F]">
                      Razorpay Payment ID
                    </p>
                    <p className="mt-1 truncate font-mono text-xs text-[#C37DF5]">
                      {payment.gatewayPaymentId || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#263044] bg-[#080B12] p-3">
                    <p className="text-[10px] text-[#707B8F]">Paid At</p>
                    <p className="mt-1 text-xs font-medium text-[#F8FAFC]">
                      {formatDateTime(payment.paidAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2-Column Details Grid */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* Left 2 Columns: Participants & Timeline */}
                <div className="space-y-5 lg:col-span-2">
                  <div className="space-y-3 rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#707B8F]">
                      Participants
                    </h4>

                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                      <div className="rounded-xl border border-[#263044] bg-[#080B12] p-3.5">
                        <span className="text-[10px] uppercase text-[#707B8F]">
                          Passenger
                        </span>
                        <p className="mt-1 font-semibold text-[#F8FAFC]">
                          {formatUserName(
                            payment.passenger,
                            payment.passengerId,
                          )}
                        </p>
                        {payment.passenger?.email && (
                          <p className="mt-0.5 truncate text-[11px] text-[#A7B0C0]">
                            {payment.passenger.email}
                          </p>
                        )}
                        {payment.passenger?.phone && (
                          <p className="mt-0.5 text-[11px] text-[#34D399]">
                            {payment.passenger.phone}
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#263044] bg-[#080B12] p-3.5">
                        <span className="text-[10px] uppercase text-[#707B8F]">
                          Driver
                        </span>
                        <p className="mt-1 font-semibold text-[#F8FAFC]">
                          {formatUserName(payment.driver, payment.driverId)}
                        </p>
                        {payment.driver?.email && (
                          <p className="mt-0.5 truncate text-[11px] text-[#A7B0C0]">
                            {payment.driver.email}
                          </p>
                        )}
                        {payment.driver?.phone && (
                          <p className="mt-0.5 text-[11px] text-[#C37DF5]">
                            {payment.driver.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#707B8F]">
                      <FiClock size={13} />
                      Transaction Timeline
                    </h4>

                    <div className="space-y-3 border-l border-[#263044] pl-4">
                      {timeline.map((step, idx) => (
                        <div key={idx} className="relative text-xs">
                          <span
                            className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${step.dotClass}`}
                          />
                          <p className="font-semibold text-[#F8FAFC]">
                            {step.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#A7B0C0]">
                            {step.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Refund Management */}
                <div className="space-y-3 rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#707B8F]">
                      Refund Details
                    </h4>
                    <RefundStatusBadge status={payment.refund.status} />
                  </div>

                  {payment.refund.status === 'none' ? (
                    <p className="rounded-xl border border-[#263044] bg-[#080B12] p-3 text-xs text-[#A7B0C0]">
                      No refund requested for this payment.
                    </p>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-[#263044] bg-[#080B12] p-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#707B8F]">Amount</span>
                        <span className="font-semibold text-[#F8FAFC]">
                          ₹
                          {(
                            payment.refund.amount || payment.amount
                          ).toLocaleString('en-IN')}
                        </span>
                      </div>

                      {payment.refund.gatewayRefundId && (
                        <div>
                          <span className="text-[10px] text-[#707B8F]">
                            Razorpay Refund ID
                          </span>
                          <p className="truncate font-mono text-[11px] text-[#C37DF5]">
                            {payment.refund.gatewayRefundId}
                          </p>
                        </div>
                      )}

                      {payment.refund.reason && (
                        <div className="border-t border-[#263044] pt-2">
                          <span className="text-[10px] text-[#707B8F]">
                            Reason
                          </span>
                          <p className="mt-0.5 text-[11px] text-[#A7B0C0]">
                            {payment.refund.reason}
                          </p>
                        </div>
                      )}

                      {payment.refund.adminNote && !canApproveRefund && (
                        <div className="border-t border-[#263044] pt-2">
                          <span className="text-[10px] text-[#707B8F]">
                            Admin Note
                          </span>
                          <p className="mt-0.5 text-[11px] text-[#A7B0C0]">
                            {payment.refund.adminNote}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {canApproveRefund && (
                    <div className="space-y-2">
                      <label
                        htmlFor="admin-payment-refund-note"
                        className="block text-[11px] font-medium text-[#A7B0C0]"
                      >
                        Admin Note{' '}
                        <span className="text-[#707B8F]">
                          (required to reject)
                        </span>
                      </label>
                      <textarea
                        id="admin-payment-refund-note"
                        rows={3}
                        maxLength={500}
                        value={adminNote}
                        onChange={(e) => {
                          setAdminNote(e.target.value);
                          if (actionError) setActionError('');
                        }}
                        placeholder="Add note for passenger / audit trail..."
                        className="w-full rounded-xl border border-[#263044] bg-[#080B12] p-2.5 text-xs text-[#F8FAFC] outline-none placeholder:text-[#707B8F] focus:border-[#C37DF5]"
                      />
                      <p className="text-[10px] text-[#707B8F]">
                        Approving calls Razorpay refund API and credits the
                        passenger&apos;s original source.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer — Inline Confirmation matching AdminUserDetailsModal */}
        {payment && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#263044] bg-[#080B12] px-6 py-4">
            <p className="text-[11px] text-[#707B8F]">
              Last updated {formatDateTime(payment.updatedAt)}
            </p>

            {confirmDecision === 'approve' ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#34D399]">
                  Process ₹
                  {(payment.refund.amount || payment.amount).toLocaleString(
                    'en-IN',
                  )}{' '}
                  refund via Razorpay?
                </span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmDecision(null)}
                  className="cursor-pointer rounded-xl border border-[#263044] px-3 py-1.5 text-xs font-medium text-[#A7B0C0] hover:text-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleConfirmDecision('approve')}
                  className="cursor-pointer rounded-xl bg-[#34D399] px-4 py-1.5 text-xs font-semibold text-[#080B12] transition hover:opacity-90 disabled:opacity-50"
                >
                  {isSubmitting ? 'Processing...' : 'Confirm Refund'}
                </button>
              </div>
            ) : confirmDecision === 'reject' ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-red-300">
                  Reject this refund request?
                </span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmDecision(null)}
                  className="cursor-pointer rounded-xl border border-[#263044] px-3 py-1.5 text-xs font-medium text-[#A7B0C0] hover:text-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleConfirmDecision('reject')}
                  className="cursor-pointer rounded-xl bg-red-500 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
                >
                  {isSubmitting ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {canRejectRefund && (
                  <button
                    type="button"
                    onClick={() => setConfirmDecision('reject')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                  >
                    <FiSlash size={14} />
                    Reject Refund
                  </button>
                )}

                {canApproveRefund && (
                  <button
                    type="button"
                    onClick={() => setConfirmDecision('approve')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C37DF5] px-4 py-2 text-xs font-semibold text-[#080B12] transition hover:bg-[#D5A0FA]"
                  >
                    <FiRotateCcw size={14} />
                    {payment.refund.status === 'requested'
                      ? 'Approve Refund'
                      : 'Initiate Refund'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
