import { useEffect, useState } from 'react';
import {
  Ban,
  CarFront,
  Clock,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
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

interface AdminPaymentDetailsDrawerProps {
  paymentId: string | null;
  accessToken: string;
  onClose: () => void;
  onUpdated: () => void;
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
    second: '2-digit',
  });
}

function formatUserName(user: AdminPaymentUser | null, fallbackId: string) {
  if (!user) return `#${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.email;
}

export default function AdminPaymentDetailsDrawer({
  paymentId,
  accessToken,
  onClose,
  onUpdated,
}: AdminPaymentDetailsDrawerProps) {
  const [payment, setPayment] = useState<AdminPayment | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [loadError, setLoadError] = useState('');

  const [adminNote, setAdminNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busyDecision, setBusyDecision] = useState<'approve' | 'reject' | null>(
    null,
  );

  const requestKey = paymentId ? `${paymentId}|${refreshCount}` : '';
  const isLoading = Boolean(paymentId) && loadedKey !== requestKey;

  useEffect(() => {
    if (!paymentId) return;
    let isActive = true;

    getAdminPaymentDetails(accessToken, paymentId)
      .then((data) => {
        if (!isActive) return;
        setPayment(data);
        setAdminNote(data.refund.adminNote ?? '');
        setLoadError('');
        setLoadedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setLoadError(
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
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paymentId, onClose]);

  if (!paymentId) return null;

  const handleDecision = async (decision: 'approve' | 'reject') => {
    if (!payment || busyDecision) return;

    const trimmedNote = adminNote.trim();
    if (decision === 'reject' && !trimmedNote) {
      setActionError(
        'Please enter an admin note explaining why the refund is rejected.',
      );
      return;
    }

    const confirmText =
      decision === 'approve'
        ? `Approve and process ₹${(payment.refund.amount || payment.amount).toLocaleString('en-IN')} refund via Razorpay?`
        : 'Reject this refund request? The passenger will be notified with your note.';

    if (!window.confirm(confirmText)) return;

    setBusyDecision(decision);
    setActionError('');
    setActionSuccess('');

    try {
      const updated = await processAdminPaymentRefund(accessToken, payment.id, {
        decision,
        ...(trimmedNote ? { adminNote: trimmedNote } : {}),
      });
      setPayment(updated);
      setAdminNote(updated.refund.adminNote ?? '');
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
      setBusyDecision(null);
    }
  };

  const canApproveRefund =
    payment?.status === 'paid' && payment.refund.status !== 'processed';
  const canRejectRefund =
    payment?.status === 'paid' && payment.refund.status === 'requested';

  const lifecycleSteps = payment
    ? [
        {
          title: 'Payment Order Initialized',
          detail: `${formatDateTime(payment.createdAt)} · ₹${payment.amount.toLocaleString('en-IN')} ${payment.currency} order (${payment.gatewayOrderId})`,
          tone: 'bg-[#36e0c0]',
        },
        ...(payment.paidAt
          ? [
              {
                title: 'Gateway Captured & Verified',
                detail: `${formatDateTime(payment.paidAt)} · Ref ${payment.gatewayPaymentId ?? '—'} verified via HMAC-SHA256`,
                tone: 'bg-[#36e0c0]',
              },
            ]
          : []),
        ...(payment.status === 'failed'
          ? [
              {
                title: 'Payment Verification Failed',
                detail: payment.failureReason || 'Gateway verification failed.',
                tone: 'bg-rose-400',
              },
            ]
          : []),
        ...(payment.refund.requestedAt
          ? [
              {
                title: 'Refund Requested',
                detail: `${formatDateTime(payment.refund.requestedAt)} · ${payment.refund.reason || 'Passenger refund request'}`,
                tone: 'bg-amber-400',
              },
            ]
          : []),
        ...(payment.refund.processedAt
          ? [
              {
                title:
                  payment.refund.status === 'processed'
                    ? 'Refund Processed via Razorpay'
                    : payment.refund.status === 'rejected'
                      ? 'Refund Request Rejected'
                      : 'Refund Attempt Failed',
                detail: `${formatDateTime(payment.refund.processedAt)}${
                  payment.refund.gatewayRefundId
                    ? ` · Ref ${payment.refund.gatewayRefundId}`
                    : ''
                }${payment.refund.adminNote ? ` · ${payment.refund.adminNote}` : ''}`,
                tone:
                  payment.refund.status === 'processed'
                    ? 'bg-[#C37DF5]'
                    : 'bg-rose-400',
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Payment Details Drawer"
        className="flex h-full w-full max-w-xl flex-col border-l border-[#263044] bg-[#0b0f19] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="border-b-2 border-b-[#36e0c0]/50 bg-[#080b12] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#C37DF5]" />
                <h2 className="font-mono text-base font-bold text-white">
                  Payment #PAY-{paymentId.slice(-6).toUpperCase()}
                </h2>
              </div>
              {payment && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={payment.status} />
                  <RefundStatusBadge status={payment.refund.status} />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment details"
              className="cursor-pointer rounded-xl border border-[#263044] bg-[#111722] p-2 text-[#929bad] transition hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {isLoading ? (
            <LoadingState message="Loading payment breakdown..." />
          ) : loadError || !payment ? (
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 text-xs text-rose-300">
              {loadError || 'Payment not found.'}
            </div>
          ) : (
            <>
              {actionSuccess && (
                <div className="rounded-xl border border-[#36e0c0]/30 bg-[#36e0c0]/10 p-3 text-xs text-[#36e0c0]">
                  {actionSuccess}
                </div>
              )}

              {actionError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {actionError}
                </div>
              )}

              {/* 1. Gateway & Transaction Breakdown */}
              <section className="rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  <CreditCard size={13} />
                  1. Gateway &amp; Transaction Breakdown
                </h3>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#929bad]">Receipt</span>
                    <span className="font-mono font-semibold text-white">
                      {payment.receipt}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#929bad]">Gateway Order ID</span>
                    <span className="truncate font-mono text-slate-200">
                      {payment.gatewayOrderId}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#929bad]">Gateway Payment ID</span>
                    <span className="truncate font-mono text-[#C37DF5]">
                      {payment.gatewayPaymentId || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#929bad]">Provider</span>
                    <span className="capitalize text-white">
                      {payment.provider}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#929bad]">Authorized Amount</span>
                    <span className="font-mono text-sm font-bold text-[#36e0c0]">
                      ₹{payment.amount.toLocaleString('en-IN')}{' '}
                      {payment.currency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#929bad]">Paid Timestamp</span>
                    <span className="font-mono text-[11px] text-slate-200">
                      {formatDateTime(payment.paidAt)}
                    </span>
                  </div>
                  {payment.failureReason && (
                    <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
                      Failure Reason: {payment.failureReason}
                    </div>
                  )}
                </div>
              </section>

              {/* 2. Associated Booking & Ride Entity */}
              <section className="space-y-3 rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  <CarFront size={13} />
                  2. Associated Booking &amp; Ride Entity
                </h3>

                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-[#263044] bg-[#080b12] px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Ticket size={14} className="text-[#C37DF5]" />
                      <div>
                        <p className="font-mono font-semibold text-white">
                          Booking #{payment.bookingId.slice(-6).toUpperCase()}
                        </p>
                        <p className="text-[11px] text-[#929bad]">
                          {payment.routeSnapshot.seatsBooked} seat
                          {payment.routeSnapshot.seatsBooked > 1
                            ? 's'
                            : ''}{' '}
                          reserved
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[#707B8F]">
                      #RID-{payment.rideId.slice(-5).toUpperCase()}
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#263044] bg-[#080b12] px-3.5 py-2.5 text-xs">
                    <p className="font-semibold text-white">
                      {payment.routeSnapshot.originName} →{' '}
                      {payment.routeSnapshot.destinationName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#929bad]">
                      Departure:{' '}
                      {formatDateTime(payment.routeSnapshot.departureTime)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#263044] bg-[#080b12] p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase text-[#707B8F]">
                      Commute Driver
                    </p>
                    <p className="mt-1 font-semibold text-white">
                      {formatUserName(payment.driver, payment.driverId)}
                    </p>
                    {payment.driver?.email && (
                      <p className="truncate text-[11px] text-[#929bad]">
                        {payment.driver.email}
                      </p>
                    )}
                    {payment.driver?.phone && (
                      <p className="text-[11px] text-[#C37DF5]">
                        {payment.driver.phone}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#263044] bg-[#080b12] p-3 text-xs">
                    <p className="text-[10px] font-bold uppercase text-[#707B8F]">
                      Passenger
                    </p>
                    <p className="mt-1 font-semibold text-white">
                      {formatUserName(payment.passenger, payment.passengerId)}
                    </p>
                    {payment.passenger?.email && (
                      <p className="truncate text-[11px] text-[#929bad]">
                        {payment.passenger.email}
                      </p>
                    )}
                    {payment.passenger?.phone && (
                      <p className="text-[11px] text-[#36e0c0]">
                        {payment.passenger.phone}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* 3. Payment & Refund Lifecycle */}
              <section className="rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  <Clock size={13} />
                  3. Payment &amp; Refund Lifecycle
                </h3>

                <div className="space-y-3 border-l border-[#263044] pl-4">
                  {lifecycleSteps.map((step, idx) => (
                    <div key={idx} className="relative text-xs">
                      <span
                        className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${step.tone}`}
                      />
                      <p className="font-semibold text-white">{step.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#929bad]">
                        {step.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. Refund Details & Admin Resolution */}
              {(payment.refund.status !== 'none' || canApproveRefund) && (
                <section className="space-y-3 rounded-2xl border border-[#C37DF5]/25 bg-[#111722] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                      <RotateCcw size={13} />
                      4. Refund Management
                    </h3>
                    <RefundStatusBadge status={payment.refund.status} />
                  </div>

                  {payment.refund.status !== 'none' && (
                    <div className="space-y-1.5 rounded-xl border border-[#263044] bg-[#080b12] p-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#929bad]">Refund Amount</span>
                        <span className="font-semibold text-white">
                          ₹
                          {(
                            payment.refund.amount || payment.amount
                          ).toLocaleString('en-IN')}
                        </span>
                      </div>
                      {payment.refund.gatewayRefundId && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[#929bad]">
                            Razorpay Refund ID
                          </span>
                          <span className="truncate font-mono text-[#C37DF5]">
                            {payment.refund.gatewayRefundId}
                          </span>
                        </div>
                      )}
                      {payment.refund.reason && (
                        <p className="pt-1 text-[11px] text-slate-300">
                          Passenger Reason: {payment.refund.reason}
                        </p>
                      )}
                      {payment.refundProcessedByUser && (
                        <p className="text-[11px] text-[#929bad]">
                          Processed By:{' '}
                          {formatUserName(
                            payment.refundProcessedByUser,
                            payment.refund.processedBy ?? '',
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {canApproveRefund && (
                    <div className="space-y-2.5">
                      <label
                        htmlFor="admin-refund-note"
                        className="block text-[11px] font-medium text-[#c7cddd]"
                      >
                        Admin Resolution Note{' '}
                        <span className="text-[#707B8F]">
                          (required if rejecting)
                        </span>
                      </label>
                      <textarea
                        id="admin-refund-note"
                        rows={3}
                        maxLength={500}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Add an internal/passenger note for this refund action..."
                        className="w-full rounded-xl border border-[#263044] bg-[#080b12] p-3 text-xs text-white placeholder-[#707B8F] outline-none focus:border-[#C37DF5]"
                      />
                    </div>
                  )}

                  <div className="rounded-xl border border-[#C37DF5]/20 bg-[#C37DF5]/5 p-3 text-[11px] text-[#A7B0C0]">
                    Approving a refund calls Razorpay&apos;s refund API for{' '}
                    <span className="font-mono text-white">
                      {payment.gatewayPaymentId || 'this payment'}
                    </span>{' '}
                    and automatically credits the passenger&apos;s original
                    payment source.
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263044] bg-[#080b12] px-5 py-3.5">
          <button
            type="button"
            disabled={isLoading || Boolean(busyDecision)}
            onClick={() => setRefreshCount((c) => c + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#263044] bg-[#111722] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <div className="flex items-center gap-2">
            {canRejectRefund && (
              <button
                type="button"
                disabled={Boolean(busyDecision)}
                onClick={() => void handleDecision('reject')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                {busyDecision === 'reject' ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <Ban size={13} />
                )}
                Reject Refund
              </button>
            )}

            {canApproveRefund && (
              <button
                type="button"
                disabled={Boolean(busyDecision)}
                onClick={() => void handleDecision('approve')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C37DF5] to-[#ec4899] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
              >
                {busyDecision === 'approve' ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <RotateCcw size={13} />
                )}
                {payment?.refund.status === 'requested'
                  ? 'Approve & Process Refund'
                  : 'Initiate Refund'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
