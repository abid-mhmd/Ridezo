import { useEffect, useState } from 'react';
import {
  FiCalendar,
  FiClock,
  FiMapPin,
  FiTruck,
  FiUser,
  FiUsers,
  FiX,
} from 'react-icons/fi';

import StatusBadge from '../../components/StatusBadge';
import UserAvatar from '../../../../components/UserAvatar';
import LoadingState from '../../../../components/LoadingState';
import {
  formatDaysShort,
  formatTime12h,
  WEEKDAYS,
} from '../../../recurring-rides/constants/recurring-ride.constants';
import type { RecurringRideDetails } from '../../../recurring-rides/types/recurring-ride.types';
import { getAdminRecurringRideDetails } from '../api/admin-recurring-rides.api';

interface AdminRecurringRideModalProps {
  accessToken: string;
  scheduleId: string | null;
  onClose: () => void;
  onViewDriver: (driverId: string) => void;
}

function formatDate(value?: string | null): string {
  if (!value) return 'Ongoing';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export default function AdminRecurringRideModal({
  accessToken,
  scheduleId,
  onClose,
  onViewDriver,
}: AdminRecurringRideModalProps) {
  const [details, setDetails] = useState<RecurringRideDetails | null>(null);
  const [error, setError] = useState('');
  const [prevScheduleId, setPrevScheduleId] = useState<string | null>(
    scheduleId,
  );

  if (scheduleId !== prevScheduleId) {
    setPrevScheduleId(scheduleId);
    setDetails(null);
    setError('');
  }

  useEffect(() => {
    if (!scheduleId) return;

    let cancelled = false;

    getAdminRecurringRideDetails(accessToken, scheduleId)
      .then((data) => {
        if (!cancelled) {
          setDetails(data);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load schedule details.',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [scheduleId, accessToken]);

  useEffect(() => {
    if (!scheduleId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [scheduleId, onClose]);

  if (!scheduleId) return null;

  const isLoading = !details && !error;
  const schedule = details?.schedule ?? null;

  const waypoints = schedule
    ? [
        { label: 'Origin Pickup', location: schedule.origin, type: 'origin' },
        ...schedule.stops.map((stop, idx) => ({
          label: `Stop ${idx + 1}`,
          location: stop,
          type: 'stop',
        })),
        {
          label: 'Final Destination',
          location: schedule.destination,
          type: 'destination',
        },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Recurring schedule details"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#263044] bg-[#0B101B] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#263044] bg-[#080B12] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-base font-bold text-[#F8FAFC]">
                {schedule
                  ? `${schedule.origin.name} → ${schedule.destination.name}`
                  : 'Recurring Schedule Details'}
              </h2>
              {schedule && <StatusBadge status={schedule.status} />}
            </div>

            {schedule && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#707B8F]">
                <span className="inline-flex items-center gap-1">
                  <FiCalendar size={11} />
                  {formatDaysShort(schedule.daysOfWeek)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <FiClock size={11} />
                  {formatTime12h(schedule.departureTime)} IST
                </span>
                <span className="font-semibold text-[#C37DF5]">
                  ₹{schedule.pricePerSeat} / seat
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#A7B0C0] transition hover:bg-[#111722] hover:text-[#F8FAFC]"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="dark-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
          {isLoading ? (
            <div className="py-16 text-center">
              <LoadingState />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-300">
              {error}
            </div>
          ) : details && schedule ? (
            <>
              {/* Summary Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#263044] bg-[#111722]/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                    Seats / Ride
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#F8FAFC]">
                    {schedule.totalSeats}
                  </p>
                </div>

                <div className="rounded-xl border border-[#263044] bg-[#111722]/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                    Subscribers
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#C37DF5]">
                    {details.subscriptions.length}
                  </p>
                </div>

                <div className="rounded-xl border border-[#263044] bg-[#111722]/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                    Upcoming Rides
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-400">
                    {details.upcomingRides.length}
                  </p>
                </div>

                <div className="rounded-xl border border-[#263044] bg-[#111722]/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                    Price / Seat
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#F8FAFC]">
                    ₹{schedule.pricePerSeat}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left Column */}
                <div className="space-y-5 lg:col-span-7">
                  {/* Route Itinerary */}
                  <div className="rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#707B8F]">
                        Route Itinerary
                      </p>
                      <span className="text-[11px] text-[#A7B0C0]">
                        {waypoints.length} Waypoints
                      </span>
                    </div>

                    <div className="space-y-3">
                      {waypoints.map((point, index) => (
                        <div
                          key={`${point.location.placeId}-${index}`}
                          className="relative flex gap-3"
                        >
                          <div className="flex flex-col items-center">
                            <span
                              className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
                                point.type === 'origin'
                                  ? 'border-[#C37DF5] bg-[#C37DF5]/15 text-[#C37DF5]'
                                  : point.type === 'destination'
                                    ? 'border-emerald-400 bg-emerald-400/15 text-emerald-400'
                                    : 'border-[#263044] bg-[#080B12] text-[#A7B0C0]'
                              }`}
                            >
                              {index + 1}
                            </span>
                            {index < waypoints.length - 1 && (
                              <span className="mt-1 h-full w-px bg-[#263044]" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 rounded-xl border border-[#263044] bg-[#080B12] p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[#F8FAFC]">
                                {point.location.name}
                              </p>
                              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium text-[#A7B0C0]">
                                {point.label}
                              </span>
                            </div>
                            <p className="mt-1 flex items-start gap-1 text-[11px] text-[#707B8F]">
                              <FiMapPin size={11} className="mt-0.5 shrink-0" />
                              <span>{point.location.address}</span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Upcoming Generated Rides */}
                  <div className="rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#707B8F]">
                      Upcoming Generated Rides ({details.upcomingRides.length})
                    </p>

                    {details.upcomingRides.length === 0 ? (
                      <p className="text-xs text-[#707B8F]">
                        No upcoming generated rides right now.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {details.upcomingRides.map((ride) => (
                          <div
                            key={ride.id}
                            className="flex items-center justify-between rounded-xl border border-[#263044] bg-[#080B12] px-3.5 py-2.5 text-xs"
                          >
                            <span className="font-medium text-[#F8FAFC]">
                              {formatDate(ride.departureTime)}
                            </span>
                            <span className="text-[#A7B0C0]">
                              {ride.totalSeats - ride.availableSeats}/
                              {ride.totalSeats} booked
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-5 lg:col-span-5">
                  {/* Schedule Cadence */}
                  <div className="rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#707B8F]">
                      Schedule Cadence
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const active = schedule.daysOfWeek.includes(day.value);
                        return (
                          <span
                            key={day.value}
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                              active
                                ? 'bg-[#C37DF5]/15 text-[#C37DF5]'
                                : 'bg-[#080B12] text-[#707B8F]'
                            }`}
                          >
                            {day.short}
                          </span>
                        );
                      })}
                    </div>
                    <div className="mt-3 space-y-1.5 rounded-xl border border-[#263044] bg-[#080B12] p-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#707B8F]">Start Date</span>
                        <span className="text-[#F8FAFC]">
                          {formatDate(schedule.startDate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#707B8F]">End Date</span>
                        <span className="text-[#F8FAFC]">
                          {formatDate(schedule.endDate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#707B8F]">Lookahead</span>
                        <span className="text-[#F8FAFC]">
                          {schedule.generateAheadDays} days
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Driver & Vehicle */}
                  <div className="space-y-4 rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#707B8F]">
                      Driver &amp; Vehicle
                    </p>

                    {schedule.driver ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            firstName={schedule.driver.firstName}
                            lastName={schedule.driver.lastName}
                            profilePhoto={schedule.driver.profilePhoto}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                              {schedule.driver.firstName}{' '}
                              {schedule.driver.lastName}
                            </p>
                            <p className="text-[11px] text-[#707B8F]">
                              Schedule Host
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onViewDriver(schedule.driver!.id)}
                          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#263044] bg-[#080B12] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition hover:border-[#C37DF5]/40 hover:text-[#C37DF5]"
                        >
                          <FiUser size={14} />
                          View Driver Profile
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-[#707B8F]">
                        Driver information unavailable
                      </p>
                    )}

                    {schedule.vehicle && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#263044] bg-[#080B12] p-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FiTruck
                            size={16}
                            className="shrink-0 text-[#A7B0C0]"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                              {schedule.vehicle.brand} {schedule.vehicle.model}
                            </p>
                            <p className="text-[10px] capitalize text-[#707B8F]">
                              {schedule.vehicle.year} · {schedule.vehicle.color}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-md bg-[#F8FAFC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#080B12]">
                          {schedule.vehicle.registrationNumber}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Default Passengers */}
                  <div className="rounded-2xl border border-[#263044] bg-[#111722]/70 p-5">
                    <p className="mb-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#707B8F]">
                      <FiUsers size={12} />
                      Default Passengers ({details.subscriptions.length})
                    </p>

                    {details.subscriptions.length === 0 ? (
                      <p className="text-xs text-[#707B8F]">
                        No recurring commuter subscriptions.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {details.subscriptions.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#263044] bg-[#080B12] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[#F8FAFC]">
                                {sub.passenger
                                  ? `${sub.passenger.firstName} ${sub.passenger.lastName ?? ''}`.trim()
                                  : `User #${sub.passengerId.slice(-5).toUpperCase()}`}
                              </p>
                              <p className="text-[10px] text-[#707B8F]">
                                {sub.seatsRequested} seat(s) ·{' '}
                                {formatDaysShort(sub.daysOfWeek)}
                              </p>
                            </div>
                            <StatusBadge status={sub.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        {schedule && (
          <div className="flex items-center justify-between border-t border-[#263044] bg-[#080B12] px-6 py-4">
            <p className="text-[11px] text-[#707B8F]">
              Created {formatDate(schedule.createdAt)}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[#263044] px-4 py-1.5 text-xs font-medium text-[#A7B0C0] transition hover:text-[#F8FAFC]"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
