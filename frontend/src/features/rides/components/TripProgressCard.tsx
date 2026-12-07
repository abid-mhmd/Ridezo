import { Check, Flag, Gauge, Navigation } from 'lucide-react';

import type { LiveDriverLocation } from '../types/active-trip-types';
import type { RideLocation, RideStatus } from '../types/ride.types';
import {
  formatRelativeSeconds,
  type TripTelemetry,
} from '../utils/trip-telemetry.utils';

interface TripProgressCardProps {
  status: RideStatus;
  waypoints: RideLocation[];
  telemetry: TripTelemetry;
  liveLocation: LiveDriverLocation | null;
  startedAt?: string | null;
  departureTime: string;
}

function formatClock(date: Date | string): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return parsed.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TripProgressCard({
  status,
  waypoints,
  telemetry,
  liveLocation,
  startedAt,
  departureTime,
}: TripProgressCardProps) {
  const origin = waypoints[0];
  const destination = waypoints[waypoints.length - 1];
  const middleStop =
    waypoints.length > 2 ? waypoints[Math.floor(waypoints.length / 2)] : null;

  const isStarted = status === 'started';
  const isCompleted = status === 'completed';

  return (
    <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Navigation size={15} className="text-[#c084fc]" />
          Trip Progress &amp; Estimated Arrival
        </h2>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#36e0c0]">
          <span
            className={`h-2 w-2 rounded-full ${
              isStarted && liveLocation
                ? 'animate-pulse bg-[#36e0c0]'
                : isCompleted
                  ? 'bg-emerald-400'
                  : 'bg-amber-400'
            }`}
          />
          {isCompleted
            ? 'Trip Completed'
            : liveLocation
              ? 'Telemetry Synced'
              : 'Waiting for Driver GPS'}
        </span>
      </div>

      {/* 4 Telemetry Metrics */}
      <div className="mt-4 rounded-xl border border-[#252e3e] bg-[#0a0e18] p-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#929bad]">
              Estimated Arrival
            </p>
            <p className="mt-1 text-xl font-bold text-white">
              {isCompleted ? 'Arrived' : formatClock(telemetry.etaDate)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#36e0c0]">
              {formatRelativeSeconds(liveLocation?.updatedAt)}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#929bad]">
              Remaining Distance
            </p>
            <p className="mt-1 text-xl font-bold text-white">
              {telemetry.remainingDistanceKm.toFixed(1)}{' '}
              <span className="text-xs font-medium text-[#929bad]">km</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#929bad]">
              of {telemetry.totalDistanceKm.toFixed(1)} km total
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#929bad]">
              Time Remaining
            </p>
            <p className="mt-1 text-xl font-bold text-white">
              {isCompleted ? '0 mins' : `~${telemetry.etaMinutes} mins`}
            </p>
            <p className="mt-0.5 text-[11px] text-[#929bad]">
              {telemetry.progressPercent}% covered
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#929bad]">
              Current Speed
            </p>
            <p className="mt-1 text-xl font-bold text-white">
              {telemetry.speedKmh !== null ? telemetry.speedKmh : '--'}{' '}
              <span className="text-xs font-medium text-[#929bad]">km/h</span>
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#36e0c0]">
              <Gauge size={11} />
              {liveLocation?.accuracy
                ? `GPS ±${liveLocation.accuracy}m`
                : 'Live speed'}
            </p>
          </div>
        </div>

        {/* Route Progress Timeline */}
        <div className="mt-6">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#1e2638]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#36e0c0] transition-all duration-700"
              style={{ width: `${Math.max(4, telemetry.progressPercent)}%` }}
            />
          </div>

          <div className="mt-3 flex items-start justify-between gap-2 text-xs">
            <div className="max-w-[34%]">
              <div className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8b5cf6]/20 text-[#c084fc]">
                  <Check size={11} />
                </span>
                <span className="truncate font-semibold text-white">
                  {origin?.name.split(',')[0]}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-[#929bad]">
                {formatClock(startedAt ?? departureTime)} ·{' '}
                <span className="text-[#36e0c0]">
                  {isStarted || isCompleted ? 'Departed' : 'Scheduled'}
                </span>
              </p>
            </div>

            {middleStop && (
              <div className="max-w-[30%] text-center">
                <p className="truncate font-semibold text-white">
                  {middleStop.name.split(',')[0]}
                </p>
                <span className="mt-1 inline-block rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-300">
                  Stop
                </span>
              </div>
            )}

            <div className="max-w-[34%] text-right">
              <div className="flex items-center justify-end gap-1.5">
                <span className="truncate font-semibold text-white">
                  {destination?.name.split(',')[0]}
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Flag size={11} />
                </span>
              </div>
              <p className="mt-1 text-[10px] text-[#929bad]">
                {isCompleted
                  ? 'Completed'
                  : `~${formatClock(telemetry.etaDate)} · Drop-off`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
