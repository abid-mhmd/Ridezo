import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LoaderCircle,
  Repeat,
  XCircle,
} from 'lucide-react';

import {
  cancelRecurringSubscription,
  getMyRecurringSubscriptions,
  getRecurringRideDetails,
  requestRecurringSubscription,
} from '../api/recurring-ride.api';
import {
  formatDaysShort,
  formatTime12h,
  SUBSCRIPTION_STATUS_STYLES,
  WEEKDAYS,
} from '../constants/recurring-ride.constants';
import type {
  RecurringRide,
  RecurringSubscription,
} from '../types/recurring-ride.types';

interface RequestRecurringSeatCardProps {
  recurringRideId: string;
  currentUserId?: string;
}

export default function RequestRecurringSeatCard({
  recurringRideId,
  currentUserId,
}: RequestRecurringSeatCardProps) {
  const [schedule, setSchedule] = useState<RecurringRide | null>(null);
  const [existingSub, setExistingSub] = useState<RecurringSubscription | null>(
    null,
  );
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [message, setMessage] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setIsLoading(true);
        const [details, mySubs] = await Promise.all([
          getRecurringRideDetails(recurringRideId),
          getMyRecurringSubscriptions().catch(() => []),
        ]);

        if (!active) return;

        setSchedule(details.schedule);
        setSelectedDays(details.schedule.daysOfWeek);

        const activeSub =
          mySubs.find(
            (sub) =>
              sub.recurringRideId === recurringRideId &&
              (sub.status === 'pending' || sub.status === 'approved'),
          ) ?? null;

        setExistingSub(activeSub);
      } catch {
        if (active) setSchedule(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [recurringRideId]);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-[#8b78ff]/25 bg-[#8b78ff]/5 p-4 text-xs text-[#c7cddd]">
        <LoaderCircle size={14} className="animate-spin text-[#8b78ff]" />
        Checking recurring commute availability...
      </div>
    );
  }

  // Hide if schedule is inactive or viewer is the driver
  if (
    !schedule ||
    schedule.status !== 'active' ||
    (currentUserId && schedule.driverId === currentUserId)
  ) {
    return null;
  }

  const toggleDay = (dayValue: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue],
    );
  };

  const handleSubmit = async () => {
    setError('');
    if (selectedDays.length === 0) {
      setError('Select at least one weekday for your commute.');
      return;
    }

    try {
      setIsSubmitting(true);
      const created = await requestRecurringSubscription(recurringRideId, {
        seatsRequested,
        daysOfWeek: selectedDays,
        ...(message.trim() && { message: message.trim() }),
      });
      setExistingSub(created);
      setIsOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit recurring commute request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!existingSub) return;
    setError('');
    try {
      setIsSubmitting(true);
      await cancelRecurringSubscription(existingSub.id);
      setExistingSub(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to cancel recurring request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const operatingDays = WEEKDAYS.filter((day) =>
    schedule.daysOfWeek.includes(day.value),
  );

  return (
    <section className="space-y-4 rounded-2xl border border-[#8b78ff]/35 bg-[#8b78ff]/10 p-5 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8b78ff]/40 bg-[#8b78ff]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d4cbff]">
              <Repeat size={11} />
              Recurring Commute Available
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#c7cddd]">
              <Clock size={12} className="text-[#36e0c0]" />
              {formatTime12h(schedule.departureTime)} IST
            </span>
          </div>

          <h2 className="text-sm font-bold text-white">
            Travel this route regularly?
          </h2>
          <p className="text-xs text-[#c7cddd]">
            Runs on{' '}
            <strong className="text-white">
              {formatDaysShort(schedule.daysOfWeek)}
            </strong>
            . Request a recurring seat so your rides are auto-booked once the
            driver approves.
          </p>
        </div>

        {existingSub ? (
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold ${SUBSCRIPTION_STATUS_STYLES[existingSub.status].classes}`}
            >
              <CheckCircle2 size={12} />
              {SUBSCRIPTION_STATUS_STYLES[existingSub.status].label}
            </span>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleCancelSubscription()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[11px] font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
            >
              <XCircle size={12} />
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
          >
            {isOpen ? 'Close' : 'Request Recurring Seat'}
          </button>
        )}
      </div>

      {existingSub && (
        <div className="rounded-xl border border-[#252e3e] bg-[#0f141e] p-3 text-xs text-[#c7cddd]">
          Requested <strong>{existingSub.seatsRequested} seat(s)</strong> for{' '}
          <strong className="text-white">
            {formatDaysShort(existingSub.daysOfWeek)}
          </strong>
          .
        </div>
      )}

      {isOpen && !existingSub && (
        <div className="space-y-4 rounded-xl border border-[#252e3e] bg-[#0f141e] p-4">
          {/* Select Days */}
          <div>
            <label className="mb-2 block text-[11px] font-semibold text-[#c7cddd]">
              Select Your Commute Days *
            </label>
            <div className="flex flex-wrap gap-2">
              {operatingDays.map((day) => {
                const active = selectedDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#8b78ff] bg-[#8b78ff]/20 text-white'
                        : 'border-[#252e3e] bg-[#161b27] text-[#929bad] hover:text-white'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seats & Note */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold text-[#c7cddd]">
                Seats Needed
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSeatsRequested((s) => Math.max(1, s - 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#252e3e] bg-[#161b27] text-white"
                >
                  -
                </button>
                <span className="flex-1 rounded-lg border border-[#252e3e] bg-[#161b27] py-1.5 text-center font-mono text-xs font-bold text-white">
                  {seatsRequested}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSeatsRequested((s) =>
                      Math.min(schedule.totalSeats, s + 1),
                    )
                  }
                  disabled={seatsRequested >= schedule.totalSeats}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#252e3e] bg-[#161b27] text-white disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[11px] font-semibold text-[#c7cddd]">
                Note to Driver (Optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g., Daily office commute to Infopark"
                className="w-full rounded-lg border border-[#252e3e] bg-[#161b27] px-3 py-2 text-xs text-white placeholder-[#738099] outline-none focus:border-[#8b78ff]"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-300" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="cursor-pointer rounded-xl border border-[#252e3e] px-3.5 py-2 text-xs font-medium text-[#929bad] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? 'Sending Request...' : 'Submit Recurring Request'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
