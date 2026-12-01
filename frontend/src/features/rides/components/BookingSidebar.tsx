import { useState } from 'react';
import { LoaderCircle, ShieldCheck } from 'lucide-react';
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
  onBook: (seats: number, passengers: BookingPassengerDetail[]) => void;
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
  onBook,
}: BookingSidebarProps) {
  const [seats, setSeats] = useState(1);
  const [selfOverride, setSelfOverride] = useState<Partial<PassengerDraft>>({});
  const [extraPassengers, setExtraPassengers] = useState<PassengerDraft[]>([]);
  const [validationError, setValidationError] = useState('');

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
    const clamped = Math.max(1, Math.min(availableSeats, nextSeats));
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

  const handleSubmit = () => {
    setValidationError('');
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

  const totalAmount = pricePerSeat * seats;
  const displayError = validationError || bookingError;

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

        {/* Seat Counter */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between text-[#929bad]">
            <span>Reserve Seats</span>
            <span>Max {availableSeats} available</span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#252e3e] bg-[#080b12] p-1.5">
            <button
              type="button"
              disabled={isBooking || seats <= 1}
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
              disabled={isBooking || seats >= availableSeats}
              onClick={() => handleSeatChange(seats + 1)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#1b2230] text-white hover:bg-[#252e3e] disabled:opacity-50"
            >
              +
            </button>
          </div>
        </div>

        {/* Passenger & Co-Passenger Details */}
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
                {idx === 0 ? 'Seat 1 · You' : `Seat ${idx + 1} · Co-Passenger`}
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
                      age: e.target.value === '' ? '' : Number(e.target.value),
                    })
                  }
                  className={fieldClass}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Fee Breakdown */}
        <div className="space-y-2 border-t border-[#252e3e] pt-3 text-xs">
          <div className="flex justify-between text-[#929bad]">
            <span>
              Seat Contribution ({seats} × ₹{pricePerSeat})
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
            <span>Total Amount</span>
            <span>₹{totalAmount}</span>
          </div>
        </div>

        <div className="space-y-1 rounded-xl border border-[#36e0c0]/30 bg-[#36e0c0]/10 p-3 text-[11px] text-[#c7cddd]">
          <p className="flex items-center gap-1 font-bold text-[#36e0c0]">
            <ShieldCheck size={13} />
            Free cancellation up to 2 hours before pickup
          </p>
          <p className="text-[10px] text-[#929bad]">
            No charges until driver accepts request.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={
            isBooking || availableSeats === 0 || rideStatus !== 'scheduled'
          }
          className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] py-3 text-xs font-semibold text-white shadow-lg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBooking ? (
            <>
              <LoaderCircle className="mr-2 inline animate-spin" size={14} />
              Sending Request...
            </>
          ) : (
            '🚀 Request to Join Ride'
          )}
        </button>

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
