import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import LoadingState from '../../../../components/LoadingState';
import {
  SAFETY_CATEGORY_LABELS,
  SAFETY_SEVERITY_STYLES,
  SAFETY_STATUS_STYLES,
  SAFETY_TYPE_LABELS,
} from '../../../safety/constants/safety.constants';
import type { SafetyIncidentStatus } from '../../../safety/types/safety.types';
import {
  getAdminSafetyIncidentDetails,
  updateAdminSafetyIncident,
} from '../api/admin-safety.api';
import {
  ADMIN_SAFETY_MESSAGES,
  ADMIN_SAFETY_STATUS_OPTIONS,
} from '../constants/admin-safety.constants';
import type { AdminSafetyIncident } from '../types/admin-safety.types';

interface AdminSafetyIncidentDetailsModalProps {
  incidentId: string | null;
  accessToken: string;
  onClose: () => void;
  onUpdated: (updated: AdminSafetyIncident) => void;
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

function formatName(
  user: { firstName?: string; lastName?: string; email?: string } | null,
  fallbackId?: string | null,
): string {
  if (!user) {
    return fallbackId ? `#${fallbackId.slice(-6).toUpperCase()}` : '—';
  }
  const full = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
  return full || user.email || '—';
}

export default function AdminSafetyIncidentDetailsModal({
  incidentId,
  accessToken,
  onClose,
  onUpdated,
}: AdminSafetyIncidentDetailsModalProps) {
  const [incident, setIncident] = useState<AdminSafetyIncident | null>(null);
  const [fetchedIncidentId, setFetchedIncidentId] = useState<string | null>(
    null,
  );
  const [status, setStatus] = useState<SafetyIncidentStatus>('open');
  const [resolutionNote, setResolutionNote] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const isLoading = Boolean(incidentId) && fetchedIncidentId !== incidentId;

  useEffect(() => {
    if (!incidentId) return;

    let isActive = true;

    getAdminSafetyIncidentDetails(accessToken, incidentId)
      .then((data) => {
        if (!isActive) return;
        setIncident(data);
        setStatus(data.status);
        setResolutionNote(data.resolutionNote ?? '');
        setError('');
        setSaveError('');
        setSaveSuccess('');
        setFetchedIncidentId(incidentId);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setIncident(null);
        setError(
          err instanceof Error
            ? err.message
            : ADMIN_SAFETY_MESSAGES.LOAD_DETAILS_FAILED,
        );
        setFetchedIncidentId(incidentId);
      });

    return () => {
      isActive = false;
    };
  }, [accessToken, incidentId]);

  // Lock body scroll & close on Escape while modal is open
  useEffect(() => {
    if (!incidentId) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [incidentId, isSaving, onClose]);

  if (!incidentId) return null;

  const handleSave = async (
    e?: FormEvent,
    overrideStatus?: SafetyIncidentStatus,
  ) => {
    e?.preventDefault();
    if (!incidentId || isSaving) return;

    const targetStatus = overrideStatus ?? status;
    const trimmedNote = resolutionNote.trim();

    if (
      (targetStatus === 'resolved' || targetStatus === 'dismissed') &&
      trimmedNote.length < 3
    ) {
      setSaveError(ADMIN_SAFETY_MESSAGES.RESOLUTION_REQUIRED_FOR_CLOSE);
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setSaveSuccess('');

    try {
      const updated = await updateAdminSafetyIncident(accessToken, incidentId, {
        status: targetStatus,
        ...(trimmedNote ? { resolutionNote: trimmedNote } : {}),
      });
      setIncident(updated);
      setStatus(updated.status);
      setResolutionNote(updated.resolutionNote ?? '');
      setSaveSuccess(ADMIN_SAFETY_MESSAGES.UPDATE_SUCCESS);
      onUpdated(updated);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : ADMIN_SAFETY_MESSAGES.UPDATE_FAILED,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const osmUrl = incident?.location
    ? `https://www.openstreetmap.org/?mlat=${incident.location.lat}&mlon=${incident.location.lng}#map=16/${incident.location.lat}/${incident.location.lng}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Safety incident details"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-[#263044] bg-[#0c101a] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#263044] bg-[#111722] px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                incident?.type === 'sos'
                  ? 'border border-rose-500/35 bg-rose-500/15 text-rose-400'
                  : 'border border-[#C37DF5]/35 bg-[#C37DF5]/15 text-[#C37DF5]'
              }`}
            >
              {incident?.type === 'sos' ? (
                <ShieldAlert size={18} />
              ) : (
                <ShieldCheck size={18} />
              )}
            </span>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-mono text-base font-bold text-white">
                  #INC-{incidentId.slice(-6).toUpperCase()}
                </h2>
                {incident && (
                  <>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SAFETY_SEVERITY_STYLES[incident.severity]}`}
                    >
                      {incident.severity}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SAFETY_STATUS_STYLES[incident.status]}`}
                    >
                      {incident.status}
                    </span>
                  </>
                )}
              </div>
              {incident && (
                <p className="mt-0.5 text-[11px] text-[#929bad]">
                  {SAFETY_TYPE_LABELS[incident.type]} ·{' '}
                  {SAFETY_CATEGORY_LABELS[incident.category]} · Logged{' '}
                  {formatDateTime(incident.createdAt)}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close incident details"
            className="cursor-pointer rounded-lg p-1.5 text-[#A7B0C0] transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {isLoading ? (
            <div className="py-12">
              <LoadingState message="Loading safety incident details..." />
            </div>
          ) : error || !incident ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
              <AlertTriangle size={24} className="mx-auto text-rose-400" />
              <p className="mt-2 text-xs text-rose-200">
                {error || ADMIN_SAFETY_MESSAGES.LOAD_DETAILS_FAILED}
              </p>
            </div>
          ) : (
            <>
              {/* 1. Incident Report & GPS Location */}
              <section className="space-y-3 rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  1. Incident Report &amp; Location
                </h3>

                <div className="rounded-xl border border-[#263044] bg-[#080b12] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#707B8F]">
                    Description
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {incident.description}
                  </p>
                </div>

                {incident.location ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#263044] bg-[#080b12] p-3.5 text-xs">
                    <div>
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#36e0c0]">
                        <MapPin size={12} />
                        Captured GPS Coordinates
                      </p>
                      <p className="mt-1 font-mono font-semibold text-white">
                        {incident.location.lat.toFixed(5)}° N,{' '}
                        {incident.location.lng.toFixed(5)}° E
                      </p>
                      {incident.location.address && (
                        <p className="mt-0.5 text-[11px] text-[#929bad]">
                          {incident.location.address}
                        </p>
                      )}
                    </div>

                    {osmUrl && (
                      <a
                        href={osmUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#36e0c0]/35 bg-[#36e0c0]/10 px-3 py-1.5 text-xs font-semibold text-[#36e0c0] transition hover:bg-[#36e0c0]/20"
                      >
                        Open on Map
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="rounded-xl border border-[#263044] bg-[#080b12] p-3 text-xs text-[#707B8F]">
                    No GPS coordinates attached.
                  </p>
                )}
              </section>

              {/* 2. Safety Confirmation Check-In */}
              <section className="space-y-2.5 rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  2. Safety Confirmation Check-In
                </h3>

                {incident.safetyConfirmedAt ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
                    <p className="flex items-center gap-1.5 font-bold text-emerald-300">
                      <CheckCircle2 size={14} />
                      User Confirmed Safe ·{' '}
                      {formatDateTime(incident.safetyConfirmedAt)}
                    </p>
                    {incident.safetyConfirmationNote && (
                      <p className="mt-1 text-emerald-100/90">
                        {incident.safetyConfirmationNote}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                    No &quot;I&apos;m Safe&quot; check-in submitted yet.
                  </div>
                )}
              </section>

              {/* 3. Stakeholders & Trip Context */}
              <section className="space-y-3 rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  3. Involved Users &amp; Trip
                </h3>

                {incident.ride && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#263044] bg-[#080b12] px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-white">
                        {incident.ride.originName.split(',')[0]} →{' '}
                        {incident.ride.destinationName.split(',')[0]}
                      </p>
                      <p className="font-mono text-[10px] text-[#707B8F]">
                        #TRP-{incident.ride.id.slice(-5).toUpperCase()} ·{' '}
                        {formatDateTime(incident.ride.departureTime)}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#263044] bg-[#111722] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#C37DF5]">
                      {incident.ride.status}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Reporter */}
                  <div className="space-y-1.5 rounded-xl border border-[#263044] bg-[#080b12] p-3.5 text-xs">
                    <p className="text-[10px] font-bold uppercase text-[#707B8F]">
                      Reporter
                    </p>
                    <p className="flex items-center gap-1.5 font-bold text-white">
                      <UserRound size={13} className="text-[#C37DF5]" />
                      {formatName(incident.reporter, incident.reporterId)}
                    </p>
                    {incident.reporter?.email && (
                      <p className="flex items-center gap-1.5 truncate text-[11px] text-[#A7B0C0]">
                        <Mail size={12} className="shrink-0" />
                        <span className="truncate">
                          {incident.reporter.email}
                        </span>
                      </p>
                    )}
                    {incident.reporter?.phone && (
                      <a
                        href={`tel:${incident.reporter.phone}`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#36e0c0] hover:underline"
                      >
                        <Phone size={12} />
                        {incident.reporter.phone}
                      </a>
                    )}
                  </div>

                  {/* Reported User */}
                  <div className="space-y-1.5 rounded-xl border border-[#263044] bg-[#080b12] p-3.5 text-xs">
                    <p className="text-[10px] font-bold uppercase text-[#707B8F]">
                      Reported User
                    </p>
                    {incident.reportedUser || incident.reportedUserId ? (
                      <>
                        <p className="flex items-center gap-1.5 font-bold text-white">
                          <UserRound size={13} className="text-rose-400" />
                          {formatName(
                            incident.reportedUser,
                            incident.reportedUserId,
                          )}
                        </p>
                        {incident.reportedUser?.email && (
                          <p className="flex items-center gap-1.5 truncate text-[11px] text-[#A7B0C0]">
                            <Mail size={12} className="shrink-0" />
                            <span className="truncate">
                              {incident.reportedUser.email}
                            </span>
                          </p>
                        )}
                        {incident.reportedUser?.phone && (
                          <a
                            href={`tel:${incident.reportedUser.phone}`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#36e0c0] hover:underline"
                          >
                            <Phone size={12} />
                            {incident.reportedUser.phone}
                          </a>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] text-[#707B8F]">
                        No specific user reported
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* 4. Admin Decision & Resolution Form */}
              <section className="rounded-2xl border border-[#263044] bg-[#111722] p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#C37DF5]">
                  4. Admin Decision &amp; Resolution
                </h3>
                <p className="mt-1 text-xs text-[#929bad]">
                  Updating status or adding a resolution note sends a real-time
                  safety update notification to the reporter.
                </p>

                <form
                  onSubmit={(e) => void handleSave(e)}
                  className="mt-3.5 space-y-3.5"
                >
                  <div>
                    <label
                      htmlFor="modal-incident-status"
                      className="mb-1.5 block text-xs font-semibold text-slate-300"
                    >
                      Incident Status
                    </label>
                    <select
                      id="modal-incident-status"
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as SafetyIncidentStatus)
                      }
                      className="w-full rounded-xl border border-[#263044] bg-[#080b12] px-3.5 py-2.5 text-xs text-white focus:border-[#C37DF5] focus:outline-none"
                    >
                      {ADMIN_SAFETY_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-resolution-note"
                      className="mb-1.5 block text-xs font-semibold text-slate-300"
                    >
                      Resolution / Investigation Note
                    </label>
                    <textarea
                      id="modal-resolution-note"
                      rows={4}
                      maxLength={1000}
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      placeholder="Document outreach taken, verification outcome, or final resolution..."
                      className="w-full rounded-xl border border-[#263044] bg-[#080b12] px-3.5 py-2.5 text-xs text-white placeholder-[#707B8F] focus:border-[#C37DF5] focus:outline-none"
                    />
                    <p className="mt-1 text-right text-[10px] text-[#707B8F]">
                      {resolutionNote.trim().length}/1000
                    </p>
                  </div>

                  {saveError && (
                    <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {saveError}
                    </p>
                  )}

                  {saveSuccess && (
                    <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                      {saveSuccess}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C37DF5] to-[#D56BCF] px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:opacity-90 disabled:opacity-50"
                    >
                      <Save size={14} />
                      {isSaving ? 'Saving...' : 'Save Update'}
                    </button>

                    <button
                      type="button"
                      disabled={isSaving || incident.status === 'resolved'}
                      onClick={() => void handleSave(undefined, 'resolved')}
                      className="cursor-pointer rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-40"
                    >
                      Mark Resolved
                    </button>

                    <button
                      type="button"
                      disabled={isSaving || incident.status === 'dismissed'}
                      onClick={() => void handleSave(undefined, 'dismissed')}
                      className="cursor-pointer rounded-xl border border-[#263044] bg-[#080b12] px-3.5 py-2.5 text-xs font-semibold text-slate-300 transition hover:text-white disabled:opacity-40"
                    >
                      Dismiss
                    </button>
                  </div>
                </form>

                {incident.resolvedAt && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#263044] pt-3 text-[11px] text-[#A7B0C0]">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} className="text-[#C37DF5]" />
                      Resolved {formatDateTime(incident.resolvedAt)}
                    </span>
                    <span>
                      By:{' '}
                      <strong className="text-white">
                        {formatName(
                          incident.resolvedByUser,
                          incident.resolvedBy,
                        )}
                      </strong>
                    </span>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
