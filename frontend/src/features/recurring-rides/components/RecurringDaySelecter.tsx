import { Repeat } from 'lucide-react';
import { formatTime12h, WEEKDAYS } from '../constants/recurring-ride.constants';
import type { RecurringRide } from '../types/recurring-ride.types';

interface RecurringDaysSelectorProps {
  schedule: RecurringRide;
  isRecurringMode: boolean;
  onModeChange: (isRecurring: boolean) => void;
  selectedDays: number[];
  onDaysChange: (days: number[]) => void;
}

export default function RecurringDaysSelector({
  schedule,
  isRecurringMode,
  onModeChange,
  selectedDays,
  onDaysChange,
}: RecurringDaysSelectorProps) {
  const operatingDays = WEEKDAYS.filter((day) =>
    schedule.daysOfWeek.includes(day.value),
  );

  const toggleDay = (dayValue: number) => {
    onDaysChange(
      selectedDays.includes(dayValue)
        ? selectedDays.filter((d) => d !== dayValue)
        : [...selectedDays, dayValue],
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#111722] p-1">
        <button
          type="button"
          onClick={() => onModeChange(false)}
          className={`cursor-pointer rounded-md py-1.5 text-[11px] font-semibold transition ${
            !isRecurringMode
              ? 'bg-[#8b78ff]/20 text-white ring-1 ring-[#8b78ff]/40'
              : 'text-[#929bad] hover:text-white'
          }`}
        >
          Single Ride
        </button>

        <button
          type="button"
          onClick={() => onModeChange(true)}
          className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold transition ${
            isRecurringMode
              ? 'bg-[#8b78ff]/20 text-white ring-1 ring-[#8b78ff]/40'
              : 'text-[#929bad] hover:text-white'
          }`}
        >
          <Repeat size={11} />
          Recurring
        </button>
      </div>

      {isRecurringMode && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-[10px] text-[#929bad]">
            <span>Select commute days</span>
            <span className="text-[#36e0c0]">
              {formatTime12h(schedule.departureTime)} IST
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {operatingDays.map((day) => {
              const active = selectedDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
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
      )}
    </div>
  );
}
