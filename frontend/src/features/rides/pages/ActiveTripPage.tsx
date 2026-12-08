import {
  ArrowLeft,
  CarFront,
  CheckCircle2,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Navigation,
  Play,
  Radio,
  Share2,
  ShieldCheck,
  Star,
  StopCircle,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import LoadingState from '../../../components/LoadingState';
import UserAvatar from '../../../components/UserAvatar';
import { useStartConversation } from '../../chat/hooks/useStartConversation';
import LiveTripMap from '../components/LiveTripMap';
import TripProgressCard from '../components/TripProgressCard';
import { useActiveTripTracking } from '../hooks/useActiveTripTracking';

export default function ActiveTripPage() {
  const { rideId } = useParams<{ rideId: string }>();
  const navigate = useNavigate();
  const { startConversation, openingKey, chatError } = useStartConversation();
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
    isConnected,
    isUpdatingStatus,
    isSharingGps,
    isSimulatingDrive,
    handleStartTrip,
    handleCompleteTrip,
    toggleRealGps,
    toggleSimulateDrive,
  } = useActiveTripTracking(rideId);

  const handleShareTrip = async () => {
    const shareUrl = `${window.location.origin}/rides/${rideId}/track`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback ignored if clipboard is blocked
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <LoadingState message="Loading active trip telemetry..." />
      </div>
    );
  }

  if (error || !snapshot || !telemetry) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <p className="text-sm font-semibold text-rose-200">
            {error || 'Active trip not found.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/my-rides')}
            className="mt-4 cursor-pointer rounded-xl border border-white/15 bg-[#111722] px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            Back to My Rides
          </button>
        </div>
      </div>
    );
  }

  const { ride, viewerRole, myBooking, passengers } = snapshot;
  const isDriver = viewerRole === 'driver';
  const isStarted = ride.status === 'started';
  const isCompleted = ride.status === 'completed';
  const canStart = ride.status === 'scheduled' || ride.status === 'full';

  const driverName = ride.driver
    ? `${ride.driver.firstName} ${ride.driver.lastName}`.trim()
    : 'Ridezo Driver';

  const originShort = ride.origin.name.split(',')[0];
  const destShort = ride.destination.name.split(',')[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Breadcrumb & Role Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#929bad]">
          <Link
            to="/my-rides"
            className="inline-flex items-center gap-1 transition hover:text-white"
          >
            <ArrowLeft size={14} />
            My Rides
          </Link>
          <span>/</span>
          <span className="font-semibold text-white">
            Active Trip (#TRP-{ride.id.slice(-5).toUpperCase()})
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8b78ff]/40 bg-[#8b78ff]/10 px-3 py-1 text-[11px] font-semibold text-[#c4b5fd]">
          {isDriver ? 'Viewing as Driver' : 'Viewing as Passenger'}
        </span>
      </div>

      {/* Main Route Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isStarted
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : isCompleted
                    ? 'border-purple-500/40 bg-purple-500/15 text-purple-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isStarted
                    ? 'animate-pulse bg-emerald-400'
                    : isCompleted
                      ? 'bg-purple-400'
                      : 'bg-amber-400'
                }`}
              />
              {isStarted
                ? 'Trip Underway · Live'
                : isCompleted
                  ? 'Trip Completed'
                  : 'Scheduled · Ready to Start'}
            </span>

            <span className="rounded-full border border-white/10 bg-[#111722] px-2.5 py-0.5 font-mono text-[10px] text-[#929bad]">
              Ref: #TRP-{ride.id.slice(-6).toUpperCase()}
            </span>

            {myBooking && (
              <span className="rounded-full border border-[#36e0c0]/30 bg-[#36e0c0]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#36e0c0]">
                {myBooking.seatsRequested} seat
                {myBooking.seatsRequested > 1 ? 's' : ''} · ₹
                {myBooking.totalPrice}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {originShort} <span className="text-[#c084fc]">→</span> {destShort}
          </h1>

          <p className="text-xs text-[#929bad]">
            {ride.startedAt
              ? `Departed ${new Date(ride.startedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
              : `Scheduled ${new Date(ride.departureTime).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`}{' '}
            ·{' '}
            <span className={isConnected ? 'text-[#36e0c0]' : 'text-amber-300'}>
              {isConnected ? 'Socket Connected' : 'Reconnecting live sync...'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleShareTrip()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#252e3e] bg-[#111722] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
        >
          <Share2 size={14} />
          {copiedLink ? 'Link Copied!' : 'Share Trip'}
        </button>
      </div>

      {/* Driver Lifecycle & Live GPS Control Bar */}
      {isDriver && !isCompleted && (
        <section className="rounded-2xl border border-fuchsia-500/30 bg-gradient-to-r from-[#161329] via-[#121626] to-[#111b24] p-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                Driver Trip Controls
              </p>
              <p className="mt-0.5 text-xs text-[#929bad]">
                {canStart
                  ? 'Start the trip to notify confirmed passengers and enable live GPS tracking.'
                  : 'Broadcast your live location to passengers or mark the trip completed on arrival.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canStart && (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => void handleStartTrip()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:opacity-90 disabled:opacity-50"
                >
                  <Play size={14} />
                  {isUpdatingStatus ? 'Starting...' : 'Start Trip'}
                </button>
              )}

              {isStarted && (
                <>
                  <button
                    type="button"
                    onClick={toggleRealGps}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      isSharingGps
                        ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/15 bg-[#0b0e18] text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <Radio size={14} />
                    {isSharingGps ? 'Stop Live GPS' : 'Share Live GPS'}
                  </button>

                  <button
                    type="button"
                    onClick={toggleSimulateDrive}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      isSimulatingDrive
                        ? 'border-fuchsia-500/50 bg-fuchsia-500/20 text-fuchsia-200'
                        : 'border-white/15 bg-[#0b0e18] text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <Navigation size={14} />
                    {isSimulatingDrive ? 'Stop Simulation' : 'Simulate Drive'}
                  </button>

                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => void handleCompleteTrip()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black transition hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <StopCircle size={14} />
                    {isUpdatingStatus ? 'Completing...' : 'Complete Trip'}
                  </button>
                </>
              )}
            </div>
          </div>

          {gpsError && (
            <p className="mt-2.5 text-xs text-rose-300">{gpsError}</p>
          )}
        </section>
      )}

      {/* Main 2-Column Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-8">
          <TripProgressCard
            status={ride.status}
            waypoints={waypoints}
            telemetry={telemetry}
            liveLocation={liveLocation}
            startedAt={ride.startedAt}
            departureTime={ride.departureTime}
          />

          {/* Trip Locations & Boarding Details */}
          <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <MapPin size={15} className="text-[#8b78ff]" />
              Trip Locations &amp; Boarding Details
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#252e3e] bg-[#0a0e18] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#c084fc]">
                  Pickup Location
                </p>
                <p className="mt-1.5 text-sm font-bold text-white">
                  {ride.origin.name}
                </p>
                <p className="mt-1 text-xs text-[#929bad]">
                  {ride.origin.address}
                </p>
                {ride.pickupInstructions && (
                  <p className="mt-2 text-xs text-[#36e0c0]">
                    Note: {ride.pickupInstructions}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#252e3e] bg-[#0a0e18] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Destination Point
                </p>
                <p className="mt-1.5 text-sm font-bold text-white">
                  {ride.destination.name}
                </p>
                <p className="mt-1 text-xs text-[#929bad]">
                  {ride.destination.address}
                </p>
                {ride.stops.length > 0 && (
                  <p className="mt-2 text-xs text-[#929bad]">
                    Via{' '}
                    {ride.stops.map((s) => s.name.split(',')[0]).join(' → ')}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Driver View: Confirmed Passengers List */}
          {isDriver && (
            <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Users size={15} className="text-[#36e0c0]" />
                  Confirmed Passengers ({passengers.length})
                </h2>
              </div>

              {passengers.length === 0 ? (
                <p className="mt-3 text-xs text-[#929bad]">
                  No confirmed passengers on this trip yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {passengers.map((p) => (
                    <div
                      key={p.bookingId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#252e3e] bg-[#0a0e18] p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          firstName={p.firstName}
                          lastName={p.lastName}
                          profilePhoto={p.profilePhoto}
                          size="small"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">
                            {p.firstName} {p.lastName}
                          </p>
                          <p className="text-[11px] text-[#929bad]">
                            {p.seatsRequested} seat
                            {p.seatsRequested > 1 ? 's' : ''} · ₹{p.totalPrice}{' '}
                            · <span className="capitalize">{p.status}</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={openingKey === p.passengerId}
                        onClick={() =>
                          void startConversation({
                            rideId: ride.id,
                            participantId: p.passengerId,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#161b27] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                      >
                        <MessageSquare size={13} className="text-[#c084fc]" />
                        {openingKey === p.passengerId
                          ? 'Opening...'
                          : 'Message'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {chatError && (
                <p className="mt-2 text-xs text-rose-400">{chatError}</p>
              )}
            </section>
          )}

          {/* Driver Profile & Verification */}
          {ride.driver && (
            <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <ShieldCheck size={15} className="text-[#36e0c0]" />
                  Driver Profile &amp; Verification
                </h2>

                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                  <Star size={12} className="fill-amber-300" />
                  {ride.driver.rating.toFixed(1)}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <UserAvatar
                    firstName={ride.driver.firstName}
                    lastName={ride.driver.lastName}
                    profilePhoto={ride.driver.profilePhoto}
                    size="small"
                  />
                  <div>
                    <p className="text-sm font-bold text-white">{driverName}</p>
                    <p className="text-xs text-[#929bad]">
                      {ride.driver.completedRideCount} trips completed ·{' '}
                      {ride.driver.reviewCount} reviews
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ride.driver.identityVerificationStatus ===
                        'verified' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 size={10} />
                          Govt ID &amp; DL Verified
                        </span>
                      )}
                      {ride.driver.languages?.length > 0 && (
                        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                          {ride.driver.languages.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!isDriver && (
                  <button
                    type="button"
                    disabled={openingKey === ride.id}
                    onClick={() => void startConversation({ rideId: ride.id })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#161b27] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                  >
                    <MessageSquare size={14} className="text-[#c084fc]" />
                    {openingKey === ride.id
                      ? 'Opening...'
                      : `Message ${ride.driver.firstName}`}
                  </button>
                )}
              </div>
              {chatError && !isDriver && (
                <p className="mt-2 text-xs text-rose-400">{chatError}</p>
              )}
            </section>
          )}

          {/* Vehicle Details */}
          {ride.vehicle && (
            <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <CarFront size={15} className="text-[#c084fc]" />
                  Vehicle Details
                </h2>

                {ride.vehicle.verificationStatus === 'approved' && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Verified Vehicle
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                {ride.vehicle.vehiclePhoto ? (
                  <img
                    src={ride.vehicle.vehiclePhoto}
                    alt={`${ride.vehicle.brand} ${ride.vehicle.model}`}
                    className="h-20 w-28 rounded-xl border border-[#252e3e] object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-28 items-center justify-center rounded-xl border border-[#252e3e] bg-[#0a0e18] text-[#8b78ff]">
                    <CarFront size={28} />
                  </div>
                )}

                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">
                      {ride.vehicle.brand} {ride.vehicle.model} (
                      {ride.vehicle.year})
                    </p>
                    <span className="rounded-md border border-[#8b78ff]/40 bg-[#8b78ff]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#c4b5fd]">
                      {ride.vehicle.registrationNumber}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] text-[#929bad]">
                    <span className="rounded-lg border border-white/10 bg-[#0a0e18] px-2.5 py-1">
                      Color: {ride.vehicle.color}
                    </span>
                    <span className="rounded-lg border border-white/10 bg-[#0a0e18] px-2.5 py-1">
                      Seats: {ride.totalSeats - ride.availableSeats}/
                      {ride.totalSeats} booked
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Live Highway Map Card (Ref 1) */}
          <section className="rounded-2xl border border-fuchsia-500/30 bg-[#121626] p-4 shadow-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              GPS Live Telemetry
            </span>
            <h3 className="mt-2 text-base font-bold text-white">
              Live Highway Map
            </h3>
            <p className="mt-1 text-xs text-[#929bad]">
              Track live driver GPS position, real-time speed, and waypoint
              approach on the interactive map.
            </p>

            <div className="mt-3">
              <LiveTripMap
                waypoints={waypoints}
                routePolyline={routePolyline}
                liveLocation={liveLocation}
                driverName={ride.driver?.firstName ?? 'Driver'}
                heightClassName="h-44"
                interactive={false}
              />
            </div>

            <button
              type="button"
              onClick={() => navigate(`/rides/${ride.id}/track`)}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:opacity-95"
            >
              <MapIcon size={15} />
              Open Live Trip Map
            </button>
          </section>

          {/* Trip Messages */}
          {!isDriver && (
            <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-4 shadow-xl">
              <h3 className="text-sm font-bold text-white">Trip Messages</h3>
              <p className="mt-1 text-xs text-[#929bad]">
                Coordinate pickup landmarks or arrival updates directly with{' '}
                {ride.driver?.firstName ?? 'your driver'}.
              </p>
              <button
                type="button"
                disabled={openingKey === ride.id}
                onClick={() => void startConversation({ rideId: ride.id })}
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#161b27] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
              >
                <MessageSquare size={14} className="text-[#c084fc]" />
                {openingKey === ride.id ? 'Opening Chat...' : 'Message Driver'}
              </button>
            </section>
          )}

          {/* Trip Safety Center */}
          <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-4 shadow-xl">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <ShieldCheck size={15} className="text-emerald-400" />
              Trip Safety Center
            </h3>
            <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              Live route tracking and verified participant room authorization
              are active for this trip.
            </div>
            <button
              type="button"
              onClick={() => void handleShareTrip()}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0a0e18] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-white/30 hover:text-white"
            >
              <Share2 size={14} />
              {copiedLink ? 'Live Link Copied!' : 'Share Live Trip Link'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/rides/${ride.id}/safety`)}
              className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
            >
              <ShieldCheck size={14} />
              Open Safety Center &amp; SOS
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
