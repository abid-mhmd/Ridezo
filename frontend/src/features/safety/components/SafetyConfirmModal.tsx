import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';

import { confirmUserSafety } from '../api/safety.api';
import { SAFETY_UI_MESSAGES } from '../constants/safety.constants';
import type { SafetyIncident } from '../types/safety.types';

interface SafetyConfirmModalProps {
  isOpen: boolean;
  rideId?: string;
  incidentId?: string;
  onClose: () => void;
  onSuccess: (incident: SafetyIncident) => void;
}

export default function SafetyConfirmModal({
  isOpen,
  rideId,
  incidentId,
  onClose,
  onSuccess,
}: SafetyConfirmModalProps) {
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError('');

    try {
      const incident = await confirmUserSafety({
        ...(incidentId ? { incidentId } : {}),
        ...(rideId ? { rideId } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setNote('');
      onSuccess(incident);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : SAFETY_UI_MESSAGES.CONFIRM_SAFE_FAILED,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-emerald-500/35 bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-500/20 bg-emerald-500/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">
                Confirm You Are Safe
              </h2>
              <p className="text-[11px] text-emerald-300">
                Records a verified safety check-in
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close safety confirmation modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-slate-300">
            {incidentId
              ? 'Let Ridezo Safety Ops know you are currently safe. Your confirmation timestamp will be attached to this incident.'
              : 'Record an "I am safe" check-in for your trip. If you have an open SOS alert, this will mark it as safety-confirmed.'}
          </p>

          <div>
            <label
              htmlFor="safe-note"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Optional note
            </label>
            <input
              id="safe-note"
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Everything is fine, reached safely"
              className="w-full rounded-xl border border-[#252e3e] bg-[#0a0e18] px-3.5 py-2.5 text-xs text-white placeholder-[#64748b] focus:border-emerald-500/50 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#252e3e] px-5 py-3.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[#252e3e] bg-[#161b27] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleConfirm()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <CheckCircle2 size={14} />
            {isSubmitting ? 'Confirming...' : "Yes, I'm Safe"}
          </button>
        </div>
      </div>
    </div>
  );
}
