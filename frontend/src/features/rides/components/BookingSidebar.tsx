import { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  LoaderCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

import RecurringDaysSelector from '../../recurring-rides/components/RecurringDaySelecter';
import {
  formatDaysShort,
  SUBSCRIPTION_STATUS_STYLES,
} from '../../recurring-rides/constants/recurring-ride.constants';
import type {
  RecurringRide,
  RecurringSubscription,
} from '../../recurring-rides/types/recurring-ride.types';
import type {
  BookingPassengerDetail,
  PassengerGender,
} from '../../bookings/types/booking-types';

export interface PassengerDraft {
  name: string;
  gender: PassengerGender | '';
  age: number | '';
}

interface BookingSidebarProps {
  pricePerSeat: number;
  availableSeats: number;
  rideStatus: string;
  selfDefaults: PassengerDraft;
  isBooking: boolean;
  bookingError: string;
  recurringSchedule?: RecurringRide | null;
  existingSubscription?: RecurringSubscription | null;
  onBook: (seats: number, passengers: BookingPassengerDetail[]) => void;
  onBookRecurring?: (
    seats: number,
    daysOfWeek: number[],
    message?: string,
  ) => Promise<void> | void;
  onCancelRecurring?: (subscriptionId: string) => Promise<void> | void;
}

const EMPTY_EXTRA: PassengerDraft = { name: '', gender: '', age: '' };

const fieldClass =
  'rounded-lg border border-[#252e3e] bg-[#111722] px-2.5 py-1.5 text-xs text-white placeholder:text-[#657086] outline-none focus:border-[#8b78ff]';

export default function BookingSidebar({
  pricePerSeat,
  availableSeats,
  rideStatus,
  selfDefaults,
  isBooking,
  bookingError,
  recurringSchedule,
  existingSubscription,
  onBook,
  onBookRecurring,
  onCancelRecurring,
}: BookingSidebarProps) {
  const [isRecurringMode, setIsRecurringMode] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[] | null>(null);
  const [recurringMessage, setRecurringMessage] = useState('');
  const [isDummyPaying, setIsDummyPaying] = useState(false);

  const [seats, setSeats] = useState(1);
  const [selfOverride, setSelfOverride] = useState<Partial<PassengerDraft>>({});
  const [extraPassengers, setExtraPassengers] = useState<PassengerDraft[]>([]);
  const [validationError, setValidationError] = useState('');

  const activeDays = selectedDays ?? recurringSchedule?.daysOfWeek ?? [];
  const maxSeats =
    isRecurringMode && recurringSchedule
      ? recurringSchedule.totalSeats
      : availableSeats;

  const primaryPassenger: PassengerDraft = {
    name: selfOverride.name ?? selfDefaults.name,
    gender: selfOverride.gender ?? selfDefaults.gender,
    age: selfOverride.age !== undefined ? selfOverride.age : selfDefaults.age,
  };

  const passengers: PassengerDraft[] = [
    primaryPassenger,
    ...extraPassengers.slice(0, Math.max(0, seats - 1)),
  ];

  const handleSeatChange = (nextSeats: number) => {
    const clamped = Math.max(1, Math.min(maxSeats, nextSeats));
    setValidationError('');
    setSeats(clamped);
    setExtraPassengers((prev) => {
      const needed = Math.max(0, clamped - 1);
      if (prev.length >= needed) return prev.slice(0, needed);
      return [
        ...prev,
        ...Array.from({ length: needed - prev.length }, () => ({
          ...EMPTY_EXTRA,
        })),
      ];
    });
  };

  const updatePassenger = (index: number, patch: Partial<PassengerDraft>) => {
    setValidationError('');
    if (index === 0) {
      setSelfOverride((prev) => ({ ...prev, ...patch }));
      return;
    }
    setExtraPassengers((list) =>
      list.map((item, i) => (i === index - 1 ? { ...item, ...patch } : item)),
    );
  };

  const totalAmount =
    isRecurringMode && recurringSchedule
      ? pricePerSeat * seats * activeDays.length
      : pricePerSeat * seats;

  const handleSubmit = async () => {
    setValidationError('');

    if (isRecurringMode && recurringSchedule && onBookRecurring) {
      if (activeDays.length === 0) {
        setValidationError('Please select at least one commute day.');
        return;
      }

      try {
        setIsDummyPaying(true);
        // Dummy upfront payment simulation (will connect to real gateway next week)
        await new Promise((resolve) => setTimeout(resolve, 500));
      } finally {
        setIsDummyPaying(false);
      }

      const note = recurringMessage.trim()
        ? `${recurringMessage.trim()} (Upfront Paid: ₹${totalAmount})`
        : `Upfront Paid: ₹${totalAmount}`;

      await onBookRecurring(seats, activeDays, note);
      return;
    }

    const validated: BookingPassengerDetail[] = [];

    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      const label = i === 0 ? 'Seat 1 (You)' : `Seat ${i + 1} (Co-passenger)`;

      if (!p.gender) {
        setValidationError(`Please select gender for ${label}.`);
        return;
      }

      const ageNum = Number(p.age);
      if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
        setValidationError(`Please enter a valid age (1–120) for ${label}.`);
        return;
      }

      validated.push({
        ...(p.name.trim() && { name: p.name.trim() }),
        gender: p.gender,
        age: ageNum,
      });
    }

    onBook(seats, validated);
  };

  const displayError = validationError || bookingError;
  const isBusy = isBooking || isDummyPaying;

  return (
    <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
      <div className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#252e3e] pb-3">
          <div>
            <span className="text-xl font-black text-white">
              ₹{pricePerSeat}
            </span>
            <span className="text-xs text-[#929bad]"> / seat</span>
          </div>
          <span className="rounded-full border border-[#36e0c0]/25 bg-[#36e0c0]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#36e0c0]">
            {availableSeats} seats left
          </span>
        </div>

        {/* Single vs Recurring Switch (only shown on generated recurring rides) */}
        {recurringSchedule && (
          <RecurringDaysSelector
            schedule={recurringSchedule}
            isRecurringMode={isRecurringMode}
            onModeChange={(next) => {
              setIsRecurringMode(next);
              setValidationError('');
            }}
            selectedDays={activeDays}
            onDaysChange={(days) => {
              setSelectedDays(days);
              setValidationError('');
            }}
          />
        )}

        {/* If Recurring mode and user already has an active/pending subscription */}
        {isRecurringMode && existingSubscription ? (
          <div className="space-y-3 rounded-xl border border-[#8b78ff]/30 bg-[#8b78ff]/10 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white">
                Recurring Commute
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${SUBSCRIPTION_STATUS_STYLES[existingSubscription.status].classes}`}
              >
                <CheckCircle2 size={11} />
                {SUBSCRIPTION_STATUS_STYLES[existingSubscription.status].label}
              </span>
            </div>

            <p className="text-[11px] text-[#c7cddd]">
              {existingSubscription.seatsRequested} seat(s) ·{' '}
              <strong className="text-white">
                {formatDaysShort(existingSubscription.daysOfWeek)}
              </strong>
            </p>

            {onCancelRecurring && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onCancelRecurring(existingSubscription.id)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                <XCircle size={13} />
                {isBusy ? 'Cancelling...' : 'Cancel Recurring Request'}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Seat Counter */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#929bad]">
                <span>Reserve Seats</span>
                <span>Max {maxSeats} available</span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#252e3e] bg-[#080b12] p-1.5">
                <button
                  type="button"
                  disabled={isBusy || seats <= 1}
                  onClick={() => handleSeatChange(seats - 1)}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#1b2230] text-white hover:bg-[#252e3e] disabled:opacity-50"
                >
                  -
                </button>

                <span className="text-xs font-bold text-white">
                  {seats} Seat{seats > 1 ? 's' : ''}
                </span>

                <button
                  type="button"
                  disabled={isBusy || seats >= maxSeats}
                  onClick={() => handleSeatChange(seats + 1)}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#1b2230] text-white hover:bg-[#252e3e] disabled:opacity-50"
                >
                  +
                </button>
              </div>
            </div>

            {/* Single Ride Passenger Details OR Recurring Note */}
            {isRecurringMode ? (
              <div className="space-y-1.5 border-t border-[#252e3e] pt-3 text-xs">
                <label className="font-semibold text-white">
                  Note to Driver (Optional)
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={recurringMessage}
                  onChange={(e) => setRecurringMessage(e.target.value)}
                  placeholder="e.g., Daily office commute"
                  className={`w-full ${fieldClass}`}
                />
              </div>
            ) : (
              <div className="space-y-2.5 border-t border-[#252e3e] pt-3 text-xs">
                <p className="font-semibold text-white">
                  Passenger Details ({seats})
                </p>

                {passengers.map((passenger, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-[#252e3e] bg-[#080b12] p-3"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#b6a8ff]">
                      {idx === 0
                        ? 'Seat 1 · You'
                        : `Seat ${idx + 1} · Co-Passenger`}
                    </p>

                    {idx > 0 && (
                      <input
                        type="text"
                        maxLength={60}
                        placeholder="Co-passenger name (optional)"
                        value={passenger.name}
                        onChange={(e) =>
                          updatePassenger(idx, { name: e.target.value })
                        }
                        className={`w-full ${fieldClass}`}
                      />
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={passenger.gender}
                        onChange={(e) =>
                          updatePassenger(idx, {
                            gender: e.target.value as PassengerGender | '',
                          })
                        }
                        className={fieldClass}
                      >
                        <option value="">Gender *</option>
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Other</option>
                      </select>

                      <input
                        type="number"
                        min={1}
                        max={120}
                        placeholder="Age *"
                        value={passenger.age}
                        onChange={(e) =>
                          updatePassenger(idx, {
                            age:
                              e.target.value === ''
                                ? ''
                                : Number(e.target.value),
                          })
                        }
                        className={fieldClass}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Fee Breakdown */}
            <div className="space-y-2 border-t border-[#252e3e] pt-3 text-xs">
              <div className="flex justify-between text-[#929bad]">
                <span>
                  {isRecurringMode
                    ? `Weekly (${seats} seat × ${activeDays.length} day${activeDays.length === 1 ? '' : 's'} × ₹${pricePerSeat})`
                    : `Seat Contribution (${seats} × ₹${pricePerSeat})`}
                </span>
                <span className="font-medium text-white">₹{totalAmount}</span>
              </div>
              <div className="flex justify-between text-[#929bad]">
                <span>Highway Safety &amp; Escrow</span>
                <span className="font-medium text-[#36e0c0]">
                  ₹0 (Community Free)
                </span>
              </div>
              <div className="flex justify-between border-t border-[#252e3e] pt-2 font-bold text-white">
                <span>
                  {isRecurringMode ? 'Upfront Total' : 'Total Amount'}
                </span>
                <span>₹{totalAmount}</span>
              </div>
            </div>

            <div className="space-y-1 rounded-xl border border-[#36e0c0]/30 bg-[#36e0c0]/10 p-3 text-[11px] text-[#c7cddd]">
              <p className="flex items-center gap-1 font-bold text-[#36e0c0]">
                <ShieldCheck size={13} />
                {isRecurringMode
                  ? 'Upfront payment locks your recurring commute request'
                  : 'Free cancellation up to 2 hours before pickup'}
              </p>
              <p className="text-[10px] text-[#929bad]">
                {isRecurringMode
                  ? 'Test Mode: Dummy pay submits your request to the driver immediately.'
                  : 'No charges until driver accepts request.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={
                isBusy ||
                (!isRecurringMode &&
                  (availableSeats === 0 || rideStatus !== 'scheduled')) ||
                (isRecurringMode && activeDays.length === 0)
              }
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] py-3 text-xs font-semibold text-white shadow-lg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <LoaderCircle className="animate-spin" size={14} />
                  {isDummyPaying
                    ? 'Processing Payment...'
                    : 'Sending Request...'}
                </>
              ) : isRecurringMode ? (
                <>
                  <CreditCard size={14} />
                  Pay ₹{totalAmount} &amp; Request Recurring
                </>
              ) : (
                '🚀 Request to Join Ride'
              )}
            </button>
          </>
        )}

        {displayError && (
          <p role="alert" className="text-xs text-red-400">
            {displayError}
          </p>
        )}

        <button
          type="button"
          className="w-full cursor-pointer rounded-xl border border-[#30394b] bg-[#161b27] py-2 text-xs font-medium text-[#c7cddd] transition hover:text-white"
        >
          Message Driver before booking
        </button>
      </div>
    </aside>
  );
}
