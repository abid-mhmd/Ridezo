import { Flag, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { createSafetyReport } from '../api/safety.api';
import {
  SAFETY_REPORT_CATEGORIES,
  SAFETY_SEVERITY_OPTIONS,
  SAFETY_UI_MESSAGES,
} from '../constants/safety.constants';
import type {
  SafetyIncident,
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
} from '../types/safety.types';

interface SafetyReportModalProps {
  isOpen: boolean;
  rideId?: string;
  reportedUserId?: string;
  currentLocation?: { lat: number; lng: number } | null;
  onClose: () => void;
  onSuccess: (incident: SafetyIncident) => void;
}

export default function SafetyReportModal({
  isOpen,
  rideId,
  reportedUserId,
  currentLocation,
  onClose,
  onSuccess,
}: SafetyReportModalProps) {
  const [category, setCategory] =
    useState<SafetyIncidentCategory>('unsafe_driving');
  const [severity, setSeverity] = useState<SafetyIncidentSeverity>('medium');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setError(SAFETY_UI_MESSAGES.DESCRIPTION_TOO_SHORT);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const incident = await createSafetyReport({
        ...(rideId ? { rideId } : {}),
        ...(reportedUserId ? { reportedUserId } : {}),
        category,
        severity,
        description: trimmed,
        ...(currentLocation
          ? { lat: currentLocation.lat, lng: currentLocation.lng }
          : {}),
      });
      setDescription('');
      setCategory('unsafe_driving');
      setSeverity('medium');
      onSuccess(incident);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : SAFETY_UI_MESSAGES.REPORT_FAILED,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#252e3e] bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#252e3e] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8b78ff]/15 text-[#c084fc]">
              <Flag size={17} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">
                Report a Safety Problem
              </h2>
              <p className="text-[11px] text-[#929bad]">
                Reviewed directly by Ridezo Trust &amp; Safety
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close report modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="space-y-4 p-5">
            {/* Category */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Issue Category
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SAFETY_REPORT_CATEGORIES.map((item) => {
                  const selected = category === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCategory(item.value)}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-[#c084fc]/60 bg-[#8b5cf6]/15 text-white'
                          : 'border-[#252e3e] bg-[#0a0e18] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <p className="text-xs font-bold">{item.label}</p>
                      <p className="mt-0.5 text-[10px] text-[#929bad]">
                        {item.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Severity */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Severity Level
              </label>
              <div className="grid grid-cols-4 gap-2">
                {SAFETY_SEVERITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSeverity(opt.value)}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition ${
                      severity === opt.value
                        ? 'border-[#c084fc] bg-[#8b5cf6]/20 text-white'
                        : 'border-[#252e3e] bg-[#0a0e18] text-[#929bad] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="safety-report-description"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                What happened? <span className="text-rose-400">*</span>
              </label>
              <textarea
                id="safety-report-description"
                rows={4}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the incident clearly (minimum 10 characters)..."
                className="w-full rounded-xl border border-[#252e3e] bg-[#0a0e18] px-3.5 py-2.5 text-xs text-white placeholder-[#64748b] focus:border-[#8b78ff] focus:outline-none"
              />
              <p className="mt-1 text-right text-[10px] text-[#929bad]">
                {description.trim().length}/1000
              </p>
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
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Safety Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
