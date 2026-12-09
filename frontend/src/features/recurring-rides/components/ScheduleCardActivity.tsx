import { useNavigate } from 'react-router-dom';
import { Eye, Navigation, Users } from 'lucide-react';

import UserAvatar from '../../../components/UserAvatar';
import {
  formatDaysShort,
  SUBSCRIPTION_STATUS_STYLES,
} from '../constants/recurring-ride.constants';
import type {
  RecurringSubscription,
  UpcomingGeneratedRide,
} from '../types/recurring-ride.types';

interface ScheduleCardActivityProps {
  scheduleId: string;
  subscriptions: RecurringSubscription[];
  upcomingRides: UpcomingGeneratedRide[];
}

export default function ScheduleCardActivity({
  scheduleId,
  subscriptions,
  upcomingRides,
}: ScheduleCardActivityProps) {
  const navigate = useNavigate();

  const activeSubs = subscriptions.filter(
    (s) => s.status === 'pending' || s.status === 'approved',
  );
  const previewRides = upcomingRides.slice(0, 3);

  return (
    <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#202838] pt-4 lg:grid-cols-2">
      {/* Default Passengers & Pending Requests */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#929bad]">
            <Users size={12} className="text-[#8b78ff]" />
            Default Passengers ({activeSubs.length})
          </span>
          <button
            type="button"
            onClick={() => navigate(`/recurring-rides/${scheduleId}`)}
            className="cursor-pointer font-semibold text-[#b9abff] hover:text-white"
          >
            Manage
          </button>
        </div>

        {activeSubs.length === 0 ? (
          <p className="rounded-xl border border-[#202838] bg-[#0f141e] px-3 py-2.5 text-xs text-[#738099]">
            No recurring commuter requests yet.
          </p>
        ) : (
          <div className="space-y-2">
            {activeSubs.slice(0, 3).map((sub) => {
              const badge = SUBSCRIPTION_STATUS_STYLES[sub.status];
              const fullName = sub.passenger
                ? `${sub.passenger.firstName} ${sub.passenger.lastName ?? ''}`.trim()
                : `Commuter #${sub.passengerId.slice(-5).toUpperCase()}`;

              return (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#222b3b] bg-[#0f141e] px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      firstName={sub.passenger?.firstName}
                      lastName={sub.passenger?.lastName}
                      profilePhoto={sub.passenger?.profilePhoto}
                      size="small"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {fullName}
                      </p>
                      <p className="truncate text-[11px] text-[#929bad]">
                        {sub.seatsRequested} seat(s) ·{' '}
                        {formatDaysShort(sub.daysOfWeek)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming Generated Rides */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-bold uppercase tracking-wider text-[#929bad]">
            Upcoming Generated Rides ({upcomingRides.length})
          </span>
          <span className="text-[10px] text-[#738099]">Next 7 Days</span>
        </div>

        {previewRides.length === 0 ? (
          <p className="rounded-xl border border-[#202838] bg-[#0f141e] px-3 py-2.5 text-xs text-[#738099]">
            No upcoming generated rides right now.
          </p>
        ) : (
          <div className="space-y-2">
            {previewRides.map((ride) => {
              const booked = Math.max(0, ride.totalSeats - ride.availableSeats);
              const isLive = ride.status === 'started';

              return (
                <div
                  key={ride.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                    isLive
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-[#222b3b] bg-[#0f141e]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">
                        {new Date(ride.departureTime).toLocaleDateString(
                          'en-IN',
                          {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          },
                        )}{' '}
                        ·{' '}
                        <span className="font-normal text-[#929bad]">
                          {new Date(ride.departureTime).toLocaleTimeString(
                            'en-IN',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                            },
                          )}
                        </span>
                      </p>
                      {isLive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                          Live
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#929bad]">
                      {booked} booked · {ride.availableSeats} left
                    </p>
                  </div>

                  {isLive ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/rides/${ride.id}/active`)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-black transition hover:bg-emerald-400"
                    >
                      <Navigation size={11} />
                      Active Trip
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate(`/rides/${ride.id}/host`)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#30394b] bg-[#161b27] px-2.5 py-1 text-[11px] font-medium text-[#d4d9e8] hover:text-white"
                    >
                      <Eye size={12} />
                      View Ride
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
