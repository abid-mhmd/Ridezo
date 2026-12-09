import { AlertTriangle, MapPin, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';

import { triggerSosAlert } from '../api/safety.api';
import { SAFETY_UI_MESSAGES } from '../constants/safety.constants';
import type { SafetyIncident } from '../types/safety.types';

interface SosConfirmModalProps {
  isOpen: boolean;
  rideId: string;
  currentLocation?: { lat: number; lng: number } | null;
  onClose: () => void;
  onSuccess: (incident: SafetyIncident) => void;
}

export default function SosConfirmModal({
  isOpen,
  rideId,
  currentLocation,
  onClose,
  onSuccess,
}: SosConfirmModalProps) {
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirmSos = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError('');

    try {
      const incident = await triggerSosAlert({
        rideId,
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(currentLocation
          ? { lat: currentLocation.lat, lng: currentLocation.lng }
          : {}),
      });
      setNote('');
      onSuccess(incident);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : SAFETY_UI_MESSAGES.SOS_FAILED,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-rose-500/40 bg-[#111522] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-rose-500/20 bg-rose-500/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
              <ShieldAlert size={18} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">
                Confirm Emergency SOS
              </h2>
              <p className="text-[11px] text-rose-300">
                Critical priority safety alert
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close SOS modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle
              size={15}
              className="mt-0.5 shrink-0 text-rose-400"
            />
            <p>
              Triggering SOS logs a <strong>CRITICAL</strong> incident for
              Ridezo Safety Ops with your trip and GPS details. If you are in
              immediate physical danger, also contact local emergency services
              (112).
            </p>
          </div>

          {currentLocation && (
            <div className="flex items-center gap-2 rounded-xl border border-[#252e3e] bg-[#0a0e18] px-3.5 py-2.5 text-xs text-[#36e0c0]">
              <MapPin size={14} className="shrink-0" />
              <span>
                GPS coordinates attached: {currentLocation.lat.toFixed(4)},{' '}
                {currentLocation.lng.toFixed(4)}
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="sos-note"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Optional emergency note
            </label>
            <textarea
              id="sos-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Briefly describe your situation if you can (optional)..."
              className="w-full rounded-xl border border-[#252e3e] bg-[#0a0e18] px-3.5 py-2.5 text-xs text-white placeholder-[#64748b] focus:border-rose-500/60 focus:outline-none"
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
            onClick={() => void handleConfirmSos()}
            className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-rose-900/40 transition hover:bg-rose-500 disabled:opacity-50"
          >
            {isSubmitting ? 'Sending SOS...' : 'Activate Emergency SOS'}
          </button>
        </div>
      </div>
    </div>
  );
}
