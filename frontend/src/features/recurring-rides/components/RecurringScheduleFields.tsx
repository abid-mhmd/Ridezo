import { Calendar, Clock, Repeat } from 'lucide-react';
import { WEEKDAYS } from '../constants/recurring-ride.constants';

interface RecurringScheduleFieldsProps {
  daysOfWeek: number[];
  departureTime: string;
  startDate: string;
  endDate: string;
  onDaysChange: (days: number[]) => void;
  onDepartureTimeChange: (time: string) => void;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
}

export default function RecurringScheduleFields({
  daysOfWeek,
  departureTime,
  startDate,
  endDate,
  onDaysChange,
  onDepartureTimeChange,
  onStartDateChange,
  onEndDateChange,
}: RecurringScheduleFieldsProps) {
  function toggleDay(dayValue: number) {
    if (daysOfWeek.includes(dayValue)) {
      onDaysChange(daysOfWeek.filter((d) => d !== dayValue));
    } else {
      onDaysChange([...daysOfWeek, dayValue]);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#8b78ff]/30 bg-[#8b78ff]/5 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#c4b8ff]">
        <Repeat size={15} />
        <span>Recurring Schedule Blueprint (Auto-generates 7 days ahead)</span>
      </div>

      {/* Operating Days */}
      <div>
        <label className="mb-2 block text-xs font-medium text-[#c7cddd]">
          Operating Days *
        </label>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => {
            const active = daysOfWeek.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                onClick={() => toggleDay(day.value)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#8b78ff] bg-[#8b78ff]/20 text-white'
                    : 'border-[#2b3446] bg-[#161b27] text-[#929bad] hover:border-[#3d4961] hover:text-white'
                }`}
              >
                {day.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Time & Dates */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#c7cddd]">
            <Clock size={13} />
            Departure Time (IST) *
          </label>
          <input
            type="time"
            required
            value={departureTime}
            onChange={(e) => onDepartureTimeChange(e.target.value)}
            className="w-full rounded-xl border border-[#2b3446] bg-[#131823] px-3 py-2.5 text-sm text-white outline-none focus:border-[#8b78ff]"
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#c7cddd]">
            <Calendar size={13} />
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="w-full rounded-xl border border-[#2b3446] bg-[#131823] px-3 py-2.5 text-sm text-white outline-none focus:border-[#8b78ff]"
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#c7cddd]">
            <Calendar size={13} />
            End Date (Optional)
          </label>
          <input
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="w-full rounded-xl border border-[#2b3446] bg-[#131823] px-3 py-2.5 text-sm text-white outline-none focus:border-[#8b78ff]"
          />
        </div>
      </div>
    </div>
  );
}
