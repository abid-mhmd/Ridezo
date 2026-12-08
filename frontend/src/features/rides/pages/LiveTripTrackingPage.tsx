import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  MapPin,
  MessageSquare,
  Navigation,
  Radio,
  Share2,
  ShieldCheck,
  Star,
  StopCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import LoadingState from '../../../components/LoadingState';
import UserAvatar from '../../../components/UserAvatar';
import { useStartConversation } from '../../chat/hooks/useStartConversation';
import LiveTripMap from '../components/LiveTripMap';
import { useActiveTripTracking } from '../hooks/useActiveTripTracking';
import {
  formatCompassHeading,
  formatRelativeSeconds,
} from '../utils/trip-telemetry.utils';

function formatClock(date: Date | string): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return parsed.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LiveTripTrackingPage() {
  const { rideId } = useParams<{ rideId: string }>();
  const navigate = useNavigate();
  const { startConversation, openingKey } = useStartConversation();
  const [copiedLink, setCopiedLink] = useState(false);

  const {
    snapshot,
    liveLocation,
    routePolyline,
    waypoints,
    telemetry,
    isLoading,
    error,
    gpsError,
    isUpdatingStatus,
    isSharingGps,
    isSimulatingDrive,
    handleCompleteTrip,
    toggleRealGps,
    toggleSimulateDrive,
  } = useActiveTripTracking(rideId);

  const handleShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <LoadingState message="Connecting to live trip map..." />
      </div>
    );
  }

  if (error || !snapshot || !telemetry) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <p className="text-sm font-semibold text-rose-200">
            {error || 'Unable to load live trip tracking.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/my-rides')}
            className="mt-4 cursor-pointer rounded-xl border border-white/15 bg-[#111722] px-4 py-2 text-xs font-semibold text-white"
          >
            Back to My Rides
          </button>
        </div>
      </div>
    );
  }

  const { ride, viewerRole, myBooking } = snapshot;
  const isDriver = viewerRole === 'driver';
  const isStarted = ride.status === 'started';
  const isCompleted = ride.status === 'completed';

  const originShort = ride.origin.name.split(',')[0];
  const destShort = ride.destination.name.split(',')[0];
  const driverName = ride.driver
    ? `${ride.driver.firstName} ${ride.driver.lastName}`.trim()
    : 'Driver';

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-4 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/rides/${ride.id}/active`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#252e3e] bg-[#111722] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
          >
            <ArrowLeft size={14} />
            Active Trip Overview
          </Link>

          <h1 className="text-lg font-bold text-white">Live Trip Tracking</h1>
          <span className="text-xs text-[#929bad]">
            {originShort} → {destShort} · #TRP-{ride.id.slice(-5).toUpperCase()}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void handleShareLink()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#252e3e] bg-[#111722] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
        >
          <Share2 size={13} />
          {copiedLink ? 'Copied!' : 'Share Trip'}
        </button>
      </div>

      {/* Full-Width Dark Interactive Map + Floating Overlays (Ref 2) */}
      <div className="relative">
        <LiveTripMap
          waypoints={waypoints}
          routePolyline={routePolyline}
          liveLocation={liveLocation}
          driverName={ride.driver?.firstName ?? 'Driver'}
          heightClassName="h-[310px] sm:h-[360px]"
          interactive
        />

        {/* Floating Top-Left ETA & GPS Sync Pill */}
        <div className="pointer-events-none absolute left-4 top-4 z-[400] space-y-2">
          <div className="rounded-xl border border-white/15 bg-[#0d111d]/90 px-3 py-2 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                Estimated Arrival
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#36e0c0]">
                {isCompleted ? 'Completed' : 'Live Sync'}
              </span>
            </div>

            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold text-white">
                {isCompleted ? 'Arrived' : formatClock(telemetry.etaDate)}
              </span>
              {!isCompleted && (
                <span className="text-xs font-semibold text-[#36e0c0]">
                  ~{telemetry.etaMinutes} mins
                </span>
              )}
            </div>

            <p className="mt-1 text-[11px] text-[#929bad]">
              {telemetry.remainingDistanceKm.toFixed(1)} km remaining ·{' '}
              {telemetry.progressPercent}% covered
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-[#0d111d]/90 px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur">
            <span
              className={`h-2 w-2 rounded-full ${
                liveLocation ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {formatRelativeSeconds(liveLocation?.updatedAt)}
            {liveLocation?.accuracy ? ` (±${liveLocation.accuracy}m)` : ''}
          </div>
        </div>

        {/* Floating Top-Right Corridor Status */}
        <div className="pointer-events-none absolute right-4 top-4 z-[400] hidden sm:block">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[#0d111d]/90 px-3.5 py-2 text-xs font-semibold text-emerald-300 backdrop-blur">
            <CheckCircle2 size={14} />
            {isStarted
              ? 'Active Route Corridor'
              : isCompleted
                ? 'Trip Completed'
                : 'Awaiting Departure'}
          </div>
        </div>

        {/* Floating Bottom-Left Speed & Compass Heading */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-[400]">
          <div className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-[#0d111d]/90 px-3.5 py-2 text-xs text-slate-200 backdrop-blur">
            <span className="font-semibold text-white">
              Speed:{' '}
              {telemetry.speedKmh !== null
                ? `${telemetry.speedKmh} km/h`
                : '--'}
            </span>
            <span className="text-white/20">|</span>
            <span className="inline-flex items-center gap-1 text-[#929bad]">
              <Compass size={13} className="text-[#c084fc]" />
              {formatCompassHeading(liveLocation?.heading)}
            </span>
          </div>
        </div>
      </div>

      {/* Driver Controls Bar on Map Page */}
      {isDriver && isStarted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fuchsia-500/30 bg-[#121626] px-4 py-3">
          <div className="text-xs text-slate-300">
            <span className="font-bold text-fuchsia-300">Driver Controls:</span>{' '}
            Stream real GPS or simulate driving along this route.
            {gpsError && (
              <span className="ml-2 text-rose-300">({gpsError})</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleRealGps}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                isSharingGps
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-[#0a0e18] text-slate-200'
              }`}
            >
              <Radio size={13} />
              {isSharingGps ? 'Stop GPS' : 'Share Live GPS'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/rides/${ride.id}/safety`)}
              className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
            >
              <ShieldCheck size={14} />
              Open Safety Center &amp; SOS
            </button>
            <button
              type="button"
              onClick={toggleSimulateDrive}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                isSimulatingDrive
                  ? 'border-fuchsia-500/50 bg-fuchsia-500/20 text-fuchsia-200'
                  : 'border-white/15 bg-[#0a0e18] text-slate-200'
              }`}
            >
              <Navigation size={13} />
              {isSimulatingDrive ? 'Stop Simulation' : 'Simulate Drive'}
            </button>
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={() => void handleCompleteTrip()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
            >
              <StopCircle size={13} />
              Complete Trip
            </button>
          </div>
        </div>
      )}

      {/* Lower Details Grid (Ref 2) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Route Waypoints + Driver & Vehicle */}
        <div className="space-y-5 lg:col-span-8">
          <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <MapPin size={15} className="text-[#c084fc]" />
                Route Waypoints
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#36e0c0]">
                {waypoints.length} Stops
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {waypoints.map((wp, idx) => {
                const isOrigin = idx === 0;
                const isDestination = idx === waypoints.length - 1;
                const stopRatio =
                  waypoints.length > 1 ? idx / (waypoints.length - 1) : 0;
                const isReached =
                  isCompleted ||
                  (isOrigin && isStarted) ||
                  telemetry.progressPercent >= Math.round(stopRatio * 100) + 5;

                return (
                  <div
                    key={`${wp.placeId}-${idx}`}
                    className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          isReached
                            ? 'bg-emerald-400'
                            : isDestination
                              ? 'border-2 border-[#36e0c0] bg-[#080b12]'
                              : 'border-2 border-[#c084fc] bg-[#080b12]'
                        }`}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-bold text-white">
                            {wp.name}
                          </p>
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#929bad]">
                            {isOrigin
                              ? 'Origin'
                              : isDestination
                                ? 'Destination'
                                : `Stop ${idx}`}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#929bad]">
                          {wp.address}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-[11px] font-semibold ${
                        isReached ? 'text-emerald-400' : 'text-[#929bad]'
                      }`}
                    >
                      {isReached
                        ? isOrigin
                          ? '✓ Departed'
                          : '✓ Reached'
                        : isDestination
                          ? `Est. ${telemetry.etaMinutes} mins`
                          : 'Upcoming'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {ride.driver && (
            <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <ShieldCheck size={15} className="text-[#c084fc]" />
                Driver &amp; Vehicle Verification
              </h2>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <UserAvatar
                  firstName={ride.driver.firstName}
                  lastName={ride.driver.lastName}
                  profilePhoto={ride.driver.profilePhoto}
                  size="small"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-white">{driverName}</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                      <Star size={11} className="fill-amber-300" />
                      {ride.driver.rating.toFixed(1)}
                    </span>
                    {ride.driver.identityVerificationStatus === 'verified' && (
                      <span className="text-[11px] font-semibold text-emerald-400">
                        ✓ ID &amp; DL Verified
                      </span>
                    )}
                  </div>
                  {ride.vehicle && (
                    <p className="text-xs text-[#929bad]">
                      {ride.vehicle.brand} {ride.vehicle.model} (
                      {ride.vehicle.year}) · {ride.vehicle.color} ·{' '}
                      <span className="font-mono text-[#c4b5fd]">
                        {ride.vehicle.registrationNumber}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar: Actions & Trip Parameters */}
        <aside className="space-y-4 lg:col-span-4">
          {!isDriver && (
            <button
              type="button"
              disabled={openingKey === ride.id}
              onClick={() => void startConversation({ rideId: ride.id })}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] px-4 py-3 text-xs font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-50"
            >
              <MessageSquare size={15} />
              {openingKey === ride.id
                ? 'Opening Chat...'
                : `Message ${ride.driver?.firstName ?? 'Driver'}`}
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleShareLink()}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#252e3e] bg-[#111722] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
          >
            <Share2 size={14} />
            {copiedLink ? 'Live Trip Link Copied!' : 'Share Live Trip Link'}
          </button>

          <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-4 shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Trip Parameters
            </h3>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#929bad]">Trip Code</span>
                <span className="font-mono font-semibold text-[#c4b5fd]">
                  #TRP-{ride.id.slice(-6).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#929bad]">Current Speed</span>
                <span className="font-semibold text-white">
                  {telemetry.speedKmh !== null
                    ? `${telemetry.speedKmh} km/h`
                    : '--'}
                </span>
              </div>
              {myBooking && (
                <div className="flex justify-between">
                  <span className="text-[#929bad]">Your Seats &amp; Fare</span>
                  <span className="font-semibold text-[#36e0c0]">
                    {myBooking.seatsRequested} seat(s) · ₹{myBooking.totalPrice}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#929bad]">GPS Sync</span>
                <span className="font-semibold text-white">
                  {formatRelativeSeconds(liveLocation?.updatedAt)}
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
