import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Flag,
  Map as MapIcon,
  MessageSquare,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import LoadingState from '../../../components/LoadingState';
import UserAvatar from '../../../components/UserAvatar';
import { useStartConversation } from '../../chat/hooks/useStartConversation';
import { getActiveTrip } from '../../rides/api/active-trip.api';
import type { ActiveTripSnapshot } from '../../rides/types/active-trip-types';
import { getMySafetyIncidents } from '../api/safety.api';
import SafetyConfirmModal from '../components/SafetyConfirmModal';
import SafetyIncidentDetailsModal from '../components/SafetyIncidentDetailsModal';
import SafetyReportModal from '../components/SafetyReportModal';
import SosConfirmModal from '../components/SosConfirmModal';
import {
  SAFETY_CATEGORY_LABELS,
  SAFETY_SEVERITY_STYLES,
  SAFETY_STATUS_STYLES,
  SAFETY_TYPE_LABELS,
  SAFETY_UI_MESSAGES,
} from '../constants/safety.constants';
import type {
  SafetyIncident,
  SafetyIncidentStatus,
} from '../types/safety.types';

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SafetyCenterPage() {
  const { rideId } = useParams<{ rideId?: string }>();
  const navigate = useNavigate();
  const { startConversation, openingKey } = useStartConversation();

  const [tripSnapshot, setTripSnapshot] = useState<ActiveTripSnapshot | null>(
    null,
  );
  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);
  const [statusFilter, setStatusFilter] = useState<SafetyIncidentStatus | ''>(
    '',
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [bannerMessage, setBannerMessage] = useState('');

  // Modal states
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [isSafeConfirmOpen, setIsSafeConfirmOpen] = useState(false);
  const [safeConfirmIncidentId, setSafeConfirmIncidentId] = useState<
    string | undefined
  >(undefined);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null,
  );

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');

      const [incidentsRes, tripRes] = await Promise.allSettled([
        getMySafetyIncidents({
          page,
          limit: 8,
          status: statusFilter,
        }),
        rideId ? getActiveTrip(rideId) : Promise.resolve(null),
      ]);

      if (incidentsRes.status === 'fulfilled') {
        setIncidents(incidentsRes.value.incidents);
        setTotalPages(incidentsRes.value.totalPages);
      } else {
        setError(SAFETY_UI_MESSAGES.LOAD_INCIDENTS_FAILED);
      }

      if (tripRes.status === 'fulfilled' && tripRes.value) {
        setTripSnapshot(tripRes.value);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, rideId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeOpenSos = incidents.find(
    (inc) =>
      inc.type === 'sos' &&
      !inc.safetyConfirmedAt &&
      (inc.status === 'open' || inc.status === 'investigating') &&
      (!rideId || inc.rideId === rideId),
  );

  const currentLocation = tripSnapshot?.liveLocation
    ? {
        lat: tripSnapshot.liveLocation.lat,
        lng: tripSnapshot.liveLocation.lng,
      }
    : tripSnapshot?.ride.lastKnownLocation
      ? {
          lat: tripSnapshot.ride.lastKnownLocation.lat,
          lng: tripSnapshot.ride.lastKnownLocation.lng,
        }
      : null;

  const showToast = (msg: string) => {
    setBannerMessage(msg);
    window.setTimeout(() => setBannerMessage(''), 4000);
  };

  const handleShareTrip = async () => {
    if (!rideId) return;
    const shareUrl = `${window.location.origin}/rides/${rideId}/track`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(SAFETY_UI_MESSAGES.LINK_COPIED);
    } catch {
      // Clipboard blocked
    }
  };

  const handleIncidentCreated = (message: string) => {
    showToast(message);
    setPage(1);
    void loadData();
  };

  const ride = tripSnapshot?.ride ?? null;
  const isDriver = tripSnapshot?.viewerRole === 'driver';
  const driverName = ride?.driver
    ? `${ride.driver.firstName} ${ride.driver.lastName}`.trim()
    : 'Driver';

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={rideId ? `/rides/${rideId}/active` : '/my-rides'}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#252e3e] bg-[#111722] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
        >
          <ArrowLeft size={14} />
          {rideId
            ? `Back to Active Trip (#TRP-${rideId.slice(-5).toUpperCase()})`
            : 'Back to My Rides'}
        </Link>

        {currentLocation && (
          <span className="font-mono text-[11px] text-[#36e0c0]">
            GPS: {currentLocation.lat.toFixed(4)}° N,{' '}
            {currentLocation.lng.toFixed(4)}° E
          </span>
        )}
      </div>

      {/* Page Title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Safety Center
          </h1>
          <p className="mt-1 text-xs text-[#929bad]">
            Emergency SOS dispatch, safety check-ins, and incident reporting —
            all in one place.
          </p>
        </div>

        {ride && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8b78ff]/40 bg-[#8b78ff]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#c4b5fd]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#36e0c0]" />
            Trip {ride.status} · #TRP-{ride.id.slice(-5).toUpperCase()}
          </span>
        )}
      </div>

      {/* Feedback Toast */}
      {bannerMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200">
          <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
          {bannerMessage}
        </div>
      )}

      {/* Safety Check-in Hero Banner ("Are you safe?" when open SOS, or Normal Status) */}
      <section
        className={`rounded-2xl border p-5 shadow-xl ${
          activeOpenSos
            ? 'border-amber-500/45 bg-gradient-to-r from-[#1f161a] via-[#171625] to-[#111722]'
            : 'border-[#252e3e] bg-[#111722]'
        }`}
      >
        {activeOpenSos ? (
          <div className="space-y-4 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-300">
              <AlertTriangle size={12} />
              Active Emergency SOS Alert
            </span>

            <div>
              <h2 className="text-xl font-bold text-white">Are you safe?</h2>
              <p className="mx-auto mt-1 max-w-xl text-xs text-slate-300">
                An open SOS incident (#INC-
                {activeOpenSos.id.slice(-6).toUpperCase()}) is currently logged
                for your trip. If everything is okay, confirm your safety below.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSafeConfirmIncidentId(activeOpenSos.id);
                  setIsSafeConfirmOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-black shadow-lg transition hover:bg-emerald-400"
              >
                <CheckCircle2 size={15} />
                I&apos;m Safe
              </button>

              <button
                type="button"
                onClick={() => setIsReportOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#161b27] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                <Flag size={14} />
                Report a Problem
              </button>

              {rideId && (
                <button
                  type="button"
                  onClick={() => setIsSosOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
                >
                  <ShieldAlert size={14} />
                  Trigger SOS Again
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                <ShieldCheck size={22} />
              </span>
              <div>
                <h2 className="text-base font-bold text-white">
                  Everything is currently normal
                </h2>
                <p className="mt-0.5 text-xs text-[#929bad]">
                  No active SOS alerts. You can log an &quot;I&apos;m Safe&quot;
                  check-in or report any concern at any time.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSafeConfirmIncidentId(undefined);
                setIsSafeConfirmOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black transition hover:bg-emerald-400"
            >
              <CheckCircle2 size={14} />
              I&apos;m Safe Check-In
            </button>
          </div>
        )}
      </section>

      {/* Active Trip Context Card (when opened from a ride) */}
      {ride && (
        <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#c084fc]">
                Active Trip Context
              </p>
              <p className="text-sm font-bold text-white">
                {ride.origin.name.split(',')[0]} →{' '}
                {ride.destination.name.split(',')[0]}
              </p>
              <p className="text-xs text-[#929bad]">
                Pickup: {ride.origin.name} · Drop-off: {ride.destination.name}
              </p>
            </div>

            {ride.driver && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#252e3e] bg-[#0a0e18] p-3">
                <UserAvatar
                  firstName={ride.driver.firstName}
                  lastName={ride.driver.lastName}
                  profilePhoto={ride.driver.profilePhoto}
                  size="small"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-white">{driverName}</p>
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-300">
                      <Star size={11} className="fill-amber-300" />
                      {ride.driver.rating.toFixed(1)}
                    </span>
                  </div>
                  {ride.vehicle && (
                    <p className="text-[11px] text-[#929bad]">
                      {ride.vehicle.brand} {ride.vehicle.model} ·{' '}
                      <span className="font-mono text-[#c4b5fd]">
                        {ride.vehicle.registrationNumber}
                      </span>
                    </p>
                  )}
                </div>

                {!isDriver && (
                  <button
                    type="button"
                    disabled={openingKey === ride.id}
                    onClick={() => void startConversation({ rideId: ride.id })}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#161b27] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                  >
                    <MessageSquare size={12} className="text-[#c084fc]" />
                    Message
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Primary Action Cards: Emergency SOS & Report a Problem */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Emergency SOS Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-rose-500/35 bg-gradient-to-br from-[#24131c] via-[#151320] to-[#111722] p-5 shadow-xl">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
                <ShieldAlert size={18} />
              </span>
              <div>
                <h3 className="text-base font-bold text-white">
                  Need immediate help?
                </h3>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  Emergency SOS Dispatch
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              Activate SOS if you feel in danger during your trip. Ridezo logs a
              critical incident with your live GPS coordinates for urgent
              review.
            </p>
          </div>

          <button
            type="button"
            disabled={!rideId}
            onClick={() => setIsSosOpen(true)}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-rose-950/50 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ShieldAlert size={15} />
            {rideId
              ? 'Activate Emergency SOS'
              : 'Open From an Active Trip to Trigger SOS'}
          </button>
        </section>

        {/* Report a Problem Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8b78ff]/15 text-[#c084fc]">
                <Flag size={18} />
              </span>
              <div>
                <h3 className="text-base font-bold text-white">
                  Report a Problem
                </h3>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                  Ridezo Trust &amp; Safety
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              Report unsafe driving, harassment, vehicle condition issues, or
              any non-emergency concern. Track status updates right below.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsReportOpen(true)}
            className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#161b27] px-4 py-3 text-xs font-bold text-white transition hover:border-[#c084fc]/50 hover:bg-white/10"
          >
            <Flag size={15} className="text-[#c084fc]" />
            Report a Problem
          </button>
        </section>
      </div>

      {/* Quick Utility Cards (when inside a ride) */}
      {rideId && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="flex items-center justify-between gap-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-4 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-white">Share Your Trip</h3>
              <p className="mt-0.5 text-xs text-[#929bad]">
                Copy your live tracking link to share with family or friends.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleShareTrip()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0e18] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-white/30"
            >
              <Share2 size={13} />
              Share Link
            </button>
          </section>

          <section className="flex items-center justify-between gap-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-4 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-white">
                View Live Trip Tracking
              </h3>
              <p className="mt-0.5 text-xs text-[#929bad]">
                Open the interactive map with live driver GPS and ETA.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/rides/${rideId}/track`)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-90"
            >
              <MapIcon size={13} />
              Open Live Map
            </button>
          </section>
        </div>
      )}

      {/* My Safety Incidents History */}
      <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252e3e] pb-4">
          <div>
            <h2 className="text-sm font-bold text-white">
              My Safety Incidents &amp; Check-Ins
            </h2>
            <p className="mt-0.5 text-xs text-[#929bad]">
              Track your SOS alerts, safety confirmations, and submitted
              reports.
            </p>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as SafetyIncidentStatus | '');
              setPage(1);
            }}
            className="rounded-xl border border-[#252e3e] bg-[#0a0e18] px-3 py-1.5 text-xs text-slate-200 focus:border-[#8b78ff] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>

        <div className="mt-4">
          {isLoading ? (
            <LoadingState message="Loading safety incidents..." />
          ) : error ? (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
              {error}
            </p>
          ) : incidents.length === 0 ? (
            <p className="rounded-xl border border-[#252e3e] bg-[#0a0e18] p-6 text-center text-xs text-[#929bad]">
              No safety incidents or check-ins recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#252e3e] bg-[#0a0e18] p-4 transition hover:border-white/20"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#c4b5fd]">
                        #INC-{inc.id.slice(-6).toUpperCase()}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        {SAFETY_TYPE_LABELS[inc.type]}
                      </span>
                      <span className="text-[11px] text-[#929bad]">
                        {SAFETY_CATEGORY_LABELS[inc.category]}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SAFETY_SEVERITY_STYLES[inc.severity]}`}
                      >
                        {inc.severity}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SAFETY_STATUS_STYLES[inc.status]}`}
                      >
                        {inc.status}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-xs text-slate-200">
                      {inc.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#929bad]">
                      <span>{formatShortDate(inc.createdAt)}</span>
                      {inc.safetyConfirmedAt && (
                        <span className="text-emerald-400">
                          ✓ Safety confirmed
                        </span>
                      )}
                      {inc.resolutionNote && (
                        <span className="text-[#c4b5fd]">
                          ✓ Resolution added
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedIncidentId(inc.id)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#161b27] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    <Eye size={13} />
                    Details
                  </button>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-lg border border-[#252e3e] bg-[#0a0e18] px-3 py-1.5 text-slate-300 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-[#929bad]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="cursor-pointer rounded-lg border border-[#252e3e] bg-[#0a0e18] px-3 py-1.5 text-slate-300 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Modals */}
      {rideId && (
        <SosConfirmModal
          isOpen={isSosOpen}
          rideId={rideId}
          currentLocation={currentLocation}
          onClose={() => setIsSosOpen(false)}
          onSuccess={() =>
            handleIncidentCreated(SAFETY_UI_MESSAGES.SOS_SUCCESS)
          }
        />
      )}

      <SafetyConfirmModal
        isOpen={isSafeConfirmOpen}
        rideId={rideId}
        incidentId={safeConfirmIncidentId}
        onClose={() => {
          setIsSafeConfirmOpen(false);
          setSafeConfirmIncidentId(undefined);
        }}
        onSuccess={() =>
          handleIncidentCreated(SAFETY_UI_MESSAGES.CONFIRM_SAFE_SUCCESS)
        }
      />

      <SafetyReportModal
        isOpen={isReportOpen}
        rideId={rideId}
        reportedUserId={ride && !isDriver ? ride.driverId : undefined}
        currentLocation={currentLocation}
        onClose={() => setIsReportOpen(false)}
        onSuccess={() =>
          handleIncidentCreated(SAFETY_UI_MESSAGES.REPORT_SUCCESS)
        }
      />

      <SafetyIncidentDetailsModal
        incidentId={selectedIncidentId}
        onClose={() => setSelectedIncidentId(null)}
        onConfirmSafe={(inc) => {
          setSafeConfirmIncidentId(inc.id);
          setIsSafeConfirmOpen(true);
        }}
      />
    </div>
  );
}
