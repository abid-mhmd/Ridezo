import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Car,
  Check,
  Clock,
  Eye,
  Users,
  X,
} from 'lucide-react';

import LoadingState from '../../../components/LoadingState';
import UserAvatar from '../../../components/UserAvatar';
import { getDriverBookingRequests } from '../../bookings/api/booking.api';
import type { Booking } from '../../bookings/types/booking-types';
import {
  cancelRecurringSubscription,
  getRecurringRideDetails,
  respondToRecurringSubscription,
} from '../api/recurring-ride.api';
import {
  formatDaysShort,
  formatTime12h,
  RECURRING_STATUS_STYLES,
  SUBSCRIPTION_STATUS_STYLES,
  WEEKDAYS,
} from '../constants/recurring-ride.constants';
import type {
  RecurringRideDetails,
  RecurringSubscription,
} from '../types/recurring-ride.types';

type SubFilter = 'all' | 'pending' | 'approved';

export default function RecurringRideDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [details, setDetails] = useState<RecurringRideDetails | null>(null);
  const [rideRequests, setRideRequests] = useState<Booking[]>([]);
  const [subFilter, setSubFilter] = useState<SubFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busySubId, setBusySubId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function fetchInitialDetails() {
      try {
        const [res, reqRes] = await Promise.all([
          getRecurringRideDetails(id!),
          getDriverBookingRequests(1, 50).catch(() => ({ bookings: [] })),
        ]);
        if (active) {
          setDetails(res);
          setRideRequests(
            Array.isArray(reqRes.bookings) ? reqRes.bookings : [],
          );
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load recurring schedule details.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchInitialDetails();
    return () => {
      active = false;
    };
  }, [id]);

  async function refreshDetails() {
    if (!id) return;
    try {
      const [res, reqRes] = await Promise.all([
        getRecurringRideDetails(id),
        getDriverBookingRequests(1, 50).catch(() => ({ bookings: [] })),
      ]);
      setDetails(res);
      setRideRequests(Array.isArray(reqRes.bookings) ? reqRes.bookings : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to refresh recurring schedule details.',
      );
    }
  }

  async function handleRespond(
    sub: RecurringSubscription,
    status: 'approved' | 'rejected',
  ) {
    setBusySubId(sub.id);
    setError('');
    try {
      await respondToRecurringSubscription(sub.id, { status });
      await refreshDetails();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to update commuter request.',
      );
    } finally {
      setBusySubId(null);
    }
  }

  async function handleRemoveDefault(subId: string) {
    setBusySubId(subId);
    setError('');
    try {
      await cancelRecurringSubscription(subId);
      await refreshDetails();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to remove commuter.',
      );
    } finally {
      setBusySubId(null);
    }
  }

  const subscriptions = useMemo(
    () => details?.subscriptions ?? [],
    [details?.subscriptions],
  );
  const pendingCount = subscriptions.filter(
    (s) => s.status === 'pending',
  ).length;
  const approvedCount = subscriptions.filter(
    (s) => s.status === 'approved',
  ).length;

  const filteredSubscriptions = useMemo(() => {
    const list =
      subFilter === 'all'
        ? subscriptions
        : subscriptions.filter((s) => s.status === subFilter);

    return [...list].sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return 0;
    });
  }, [subscriptions, subFilter]);

  if (loading) {
    return <LoadingState message="Loading schedule details..." />;
  }

  if (!details) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 text-center text-sm text-red-300">
        {error || 'Recurring schedule not found.'}
      </div>
    );
  }

  const { schedule, upcomingRides } = details;
  const badge = RECURRING_STATUS_STYLES[schedule.status];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/recurring-rides')}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#929bad] hover:text-white"
      >
        <ArrowLeft size={14} />
        Back to Recurring Rides
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
            >
              {badge.label}
            </span>
            <span className="font-mono text-xs text-[#929bad]">
              SCH-{schedule.id.slice(-5).toUpperCase()}
            </span>
            <span className="text-xs text-[#b9abff]">
              {formatDaysShort(schedule.daysOfWeek)}
            </span>
          </div>

          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-2xl font-bold text-white">
            <span>{schedule.origin.name}</span>
            <ArrowRight size={18} className="text-[#8b78ff]" />
            <span>{schedule.destination.name}</span>
          </h1>

          <p className="mt-1 flex items-center gap-3 text-xs text-[#929bad]">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} className="text-[#36e0c0]" />
              Departs {formatTime12h(schedule.departureTime)} IST
            </span>
            <span>·</span>
            <span>Auto-generates {schedule.generateAheadDays} days ahead</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#252e3e] bg-[#131823] px-4 py-2.5 text-right">
          <p className="text-[11px] text-[#929bad]">Fare per Seat</p>
          <p className="text-lg font-bold text-[#36e0c0]">
            ₹{schedule.pricePerSeat}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Route, Cadence & Vehicle */}
        <div className="space-y-5 lg:col-span-2">
          {/* Route & Stops */}
          <div className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5">
            <h2 className="text-sm font-semibold text-white">
              Configured Route &amp; Intermediate Stops
            </h2>
            <div className="mt-4 space-y-3 border-l border-[#2c364b] pl-4 text-xs">
              <div>
                <p className="font-semibold text-white">
                  {schedule.origin.name}
                </p>
                <p className="text-[#929bad]">{schedule.origin.address}</p>
              </div>
              {schedule.stops.map((stop, idx) => (
                <div key={`${stop.placeId}-${idx}`}>
                  <p className="font-medium text-[#d4d9e8]">
                    Stop {idx + 1}: {stop.name}
                  </p>
                  <p className="text-[#929bad]">{stop.address}</p>
                </div>
              ))}
              <div>
                <p className="font-semibold text-white">
                  {schedule.destination.name}
                </p>
                <p className="text-[#929bad]">{schedule.destination.address}</p>
              </div>
            </div>
            {schedule.pickupInstructions && (
              <p className="mt-4 rounded-xl bg-[#0f141e] p-3 text-xs text-[#c7cddd]">
                <strong className="text-white">Pickup Note:</strong>{' '}
                {schedule.pickupInstructions}
              </p>
            )}
          </div>

          {/* Cadence & Vehicle */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Calendar size={15} className="text-[#8b78ff]" />
                Cadence &amp; Validity
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {WEEKDAYS.map((day) => {
                  const active = schedule.daysOfWeek.includes(day.value);
                  return (
                    <span
                      key={day.value}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        active
                          ? 'bg-[#8b78ff]/20 text-[#d4cbff] ring-1 ring-[#8b78ff]/40'
                          : 'bg-[#1a2030] text-[#5e6880]'
                      }`}
                    >
                      {day.short}
                    </span>
                  );
                })}
              </div>
              <div className="mt-4 space-y-1.5 text-xs text-[#929bad]">
                <p>
                  Start:{' '}
                  <span className="text-white">
                    {new Date(schedule.startDate).toLocaleDateString()}
                  </span>
                </p>
                <p>
                  End:{' '}
                  <span className="text-white">
                    {schedule.endDate
                      ? new Date(schedule.endDate).toLocaleDateString()
                      : 'Continuous until cancelled'}
                  </span>
                </p>
              </div>
            </div>

            {schedule.vehicle && (
              <div className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Car size={15} className="text-[#36e0c0]" />
                  Attached Vehicle
                </h2>
                <p className="mt-3 text-sm font-bold text-white">
                  {schedule.vehicle.brand} {schedule.vehicle.model} (
                  {schedule.vehicle.year})
                </p>
                <p className="mt-1 font-mono text-xs text-[#929bad]">
                  {schedule.vehicle.registrationNumber} ·{' '}
                  {schedule.vehicle.color}
                </p>
                <p className="mt-2 text-xs text-[#c7cddd]">
                  Max Configured Seats: <strong>{schedule.totalSeats}</strong>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Default Passengers */}
        <div className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users size={15} className="text-[#8b78ff]" />
              Default Passengers ({subscriptions.length})
            </h2>
            {pendingCount > 0 && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                {pendingCount} Pending
              </span>
            )}
          </div>

          {/* Filter Pills */}
          {subscriptions.length > 0 && (
            <div className="mt-3 flex gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${subscriptions.length})` },
                  { id: 'pending', label: `Pending (${pendingCount})` },
                  { id: 'approved', label: `Approved (${approvedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubFilter(tab.id)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    subFilter === tab.id
                      ? 'border-[#8b78ff] bg-[#8b78ff]/20 text-white'
                      : 'border-[#252e3e] bg-[#0f141e] text-[#929bad] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {filteredSubscriptions.length === 0 ? (
            <p className="mt-4 text-xs text-[#929bad]">
              {subscriptions.length === 0
                ? 'No recurring commuter requests yet. Approved passengers are automatically booked when new rides are generated.'
                : 'No commuters in this filter.'}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredSubscriptions.map((sub) => {
                const subBadge = SUBSCRIPTION_STATUS_STYLES[sub.status];
                const isBusy = busySubId === sub.id;
                const fullName = sub.passenger
                  ? `${sub.passenger.firstName} ${sub.passenger.lastName ?? ''}`.trim()
                  : `Commuter #${sub.passengerId.slice(-5).toUpperCase()}`;

                return (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-[#222b3b] bg-[#0f141e] p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          firstName={sub.passenger?.firstName}
                          lastName={sub.passenger?.lastName}
                          profilePhoto={sub.passenger?.profilePhoto}
                          size="small"
                        />
                        <div>
                          <p className="font-semibold text-white">{fullName}</p>
                          <p className="text-[11px] text-[#929bad]">
                            {sub.seatsRequested} seat(s) ·{' '}
                            {formatDaysShort(sub.daysOfWeek)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${subBadge.classes}`}
                      >
                        {subBadge.label}
                      </span>
                    </div>

                    {sub.message && (
                      <p className="mt-2 text-[11px] text-[#c7cddd]">
                        “{sub.message}”
                      </p>
                    )}

                    {sub.status === 'pending' && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRespond(sub, 'approved')}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-500/20 py-1.5 font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-50"
                        >
                          <Check size={13} />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRespond(sub, 'rejected')}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-red-500/15 py-1.5 font-semibold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
                        >
                          <X size={13} />
                          Decline
                        </button>
                      </div>
                    )}

                    {sub.status === 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRemoveDefault(sub.id)}
                        className="mt-3 w-full cursor-pointer rounded-lg border border-[#2c3548] py-1.5 text-[11px] font-medium text-[#929bad] hover:text-red-300 disabled:opacity-50"
                      >
                        Remove from Default
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Generated Ride Instances */}
      <div className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Upcoming Generated Ride Instances ({upcomingRides.length})
          </h2>
        </div>

        {upcomingRides.length === 0 ? (
          <p className="mt-3 text-xs text-[#929bad]">
            No upcoming generated rides right now.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#202838]">
            {upcomingRides.map((ride) => {
              const bookedSeats = Math.max(
                0,
                ride.totalSeats - ride.availableSeats,
              );
              const pendingForRide = rideRequests.filter(
                (b) => b.rideId === ride.id && b.status === 'pending',
              ).length;
              const acceptedForRide = rideRequests.filter(
                (b) => b.rideId === ride.id && b.status === 'accepted',
              ).length;

              return (
                <div
                  key={ride.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {new Date(ride.departureTime).toLocaleDateString(
                        undefined,
                        {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        },
                      )}
                    </p>
                    <p className="text-[#929bad]">
                      {new Date(ride.departureTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {bookedSeats} booked / {ride.availableSeats} left
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {pendingForRide > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/rides/${ride.id}/requests?tab=pending`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-3 py-1.5 font-semibold text-white transition hover:opacity-90"
                      >
                        Requests ({pendingForRide})
                      </button>
                    )}

                    {acceptedForRide > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/rides/${ride.id}/requests?tab=accepted`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#36e0c0]/30 bg-[#36e0c0]/10 px-3 py-1.5 font-semibold text-[#36e0c0] transition hover:bg-[#36e0c0]/20"
                      >
                        Bookings ({acceptedForRide})
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(`/rides/${ride.id}/host`)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#30394b] bg-[#161b27] px-3 py-1.5 font-medium text-[#d4d9e8] hover:text-white"
                    >
                      <Eye size={13} />
                      View Ride
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
