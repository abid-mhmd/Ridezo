import { Calendar, CalendarSync } from 'lucide-react';

interface RideTypeToggleProps {
  isRecurring: boolean;
  onChange: (isRecurring: boolean) => void;
}

export default function RideTypeToggle({
  isRecurring,
  onChange,
}: RideTypeToggleProps) {
  return (
    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#252e3e] bg-[#080b12] p-1">
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
          !isRecurring
            ? 'border border-[#8b78ff]/40 bg-[#161c2c] text-white shadow-sm'
            : 'border border-transparent text-[#929bad] hover:text-white'
        }`}
      >
        <Calendar
          size={14}
          className={!isRecurring ? 'text-[#b6a8ff]' : 'text-[#738099]'}
        />
        One-Time Ride
      </button>

      <button
        type="button"
        onClick={() => onChange(true)}
        className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
          isRecurring
            ? 'border border-[#8b78ff]/40 bg-[#161c2c] text-white shadow-sm'
            : 'border border-transparent text-[#929bad] hover:text-white'
        }`}
      >
        <CalendarSync
          size={14}
          className={isRecurring ? 'text-[#b6a8ff]' : 'text-[#738099]'}
        />
        Recurring Schedule
      </button>
    </div>
  );
}
