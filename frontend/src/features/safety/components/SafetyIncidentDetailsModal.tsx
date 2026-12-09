import {
  CheckCircle2,
  Clock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import LoadingState from '../../../components/LoadingState';
import { getMySafetyIncidentDetails } from '../api/safety.api';
import {
  SAFETY_CATEGORY_LABELS,
  SAFETY_SEVERITY_STYLES,
  SAFETY_STATUS_STYLES,
  SAFETY_TYPE_LABELS,
  SAFETY_UI_MESSAGES,
} from '../constants/safety.constants';
import type { SafetyIncident } from '../types/safety.types';

interface SafetyIncidentDetailsModalProps {
  incidentId: string | null;
  onClose: () => void;
  onConfirmSafe?: (incident: SafetyIncident) => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SafetyIncidentDetailsModal({
  incidentId,
  onClose,
  onConfirmSafe,
}: SafetyIncidentDetailsModalProps) {
  const [incident, setIncident] = useState<SafetyIncident | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!incidentId) return;
    let isCancelled = false;

    const load = async () => {
      try {
        setIsLoading(true);
        setError('');
        const data = await getMySafetyIncidentDetails(incidentId);
        if (!isCancelled) setIncident(data);
      } catch (err) {
        if (!isCancelled) {
          setError(
            err instanceof Error
              ? err.message
              : SAFETY_UI_MESSAGES.LOAD_DETAILS_FAILED,
          );
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [incidentId]);

  if (!incidentId) return null;

  const canConfirmSafe =
    incident &&
    incident.type === 'sos' &&
    !incident.safetyConfirmedAt &&
    (incident.status === 'open' || incident.status === 'investigating');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#252e3e] bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#252e3e] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                incident?.type === 'sos'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-[#8b78ff]/15 text-[#c084fc]'
              }`}
            >
              {incident?.type === 'sos' ? (
                <ShieldAlert size={18} />
              ) : (
                <ShieldCheck size={18} />
              )}
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">Incident Details</h2>
              <p className="font-mono text-[11px] text-[#929bad]">
                #INC-{incidentId.slice(-6).toUpperCase()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close incident details"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
          {isLoading ? (
            <LoadingState message="Loading incident details..." />
          ) : error || !incident ? (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
              {error || SAFETY_UI_MESSAGES.LOAD_DETAILS_FAILED}
            </p>
          ) : (
            <>
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {SAFETY_TYPE_LABELS[incident.type]}
                </span>
                <span className="rounded-full border border-[#8b78ff]/35 bg-[#8b78ff]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#c4b5fd]">
                  {SAFETY_CATEGORY_LABELS[incident.category]}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${SAFETY_SEVERITY_STYLES[incident.severity]}`}
                >
                  {incident.severity}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${SAFETY_STATUS_STYLES[incident.status]}`}
                >
                  {incident.status}
                </span>
              </div>

              {/* Description */}
              <div className="rounded-xl border border-[#252e3e] bg-[#0a0e18] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                  Description
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {incident.description}
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#252e3e] bg-[#0a0e18] p-3.5 text-xs">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#929bad]">
                    <Clock size={12} /> Reported At
                  </p>
                  <p className="mt-1 font-semibold text-white">
                    {formatDateTime(incident.createdAt)}
                  </p>
                </div>

                {incident.location && (
                  <div className="rounded-xl border border-[#252e3e] bg-[#0a0e18] p-3.5 text-xs">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#36e0c0]">
                      <MapPin size={12} /> GPS Location
                    </p>
                    <p className="mt-1 font-mono font-semibold text-white">
                      {incident.location.lat.toFixed(5)},{' '}
                      {incident.location.lng.toFixed(5)}
                    </p>
                    {incident.location.address && (
                      <p className="mt-0.5 text-[11px] text-[#929bad]">
                        {incident.location.address}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Safety Confirmation */}
              {incident.safetyConfirmedAt && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-emerald-300">
                    <CheckCircle2 size={14} />
                    Safety Confirmed ·{' '}
                    {formatDateTime(incident.safetyConfirmedAt)}
                  </p>
                  {incident.safetyConfirmationNote && (
                    <p className="mt-1 text-emerald-100/90">
                      {incident.safetyConfirmationNote}
                    </p>
                  )}
                </div>
              )}

              {/* Admin Resolution Note */}
              {incident.resolutionNote && (
                <div className="rounded-xl border border-[#8b78ff]/30 bg-[#8b78ff]/10 p-4 text-xs">
                  <p className="font-bold text-[#c4b5fd]">
                    Safety Team Resolution
                    {incident.resolvedAt
                      ? ` · ${formatDateTime(incident.resolvedAt)}`
                      : ''}
                  </p>
                  <p className="mt-1 text-slate-200">
                    {incident.resolutionNote}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#252e3e] px-5 py-3.5">
          {canConfirmSafe && onConfirmSafe && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onConfirmSafe(incident);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black transition hover:bg-emerald-400"
            >
              <CheckCircle2 size={14} />
              Confirm I&apos;m Safe
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[#252e3e] bg-[#161b27] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
