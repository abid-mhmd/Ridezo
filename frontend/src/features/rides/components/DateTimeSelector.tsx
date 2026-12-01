export interface DateTimeParts {
  date: string;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
}

export function getTodayLocalDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function to24HourTime(
  hourValue: string,
  minuteValue: string,
  period: 'AM' | 'PM',
): string {
  let hour = Number(hourValue);

  if (period === 'AM') {
    if (hour === 12) hour = 0;
  } else if (hour !== 12) {
    hour += 12;
  }

  return `${String(hour).padStart(2, '0')}:${minuteValue}`;
}

export function partsToDate(parts: DateTimeParts): Date | null {
  if (!parts.date || !parts.hour || !parts.minute) return null;
  const time24 = to24HourTime(parts.hour, parts.minute, parts.period);
  const parsed = new Date(`${parts.date}T${time24}:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isoToDateTimeParts(
  isoDate?: string,
  fallback?: DateTimeParts,
): DateTimeParts {
  const defaultParts: DateTimeParts = fallback ?? {
    date: '',
    hour: '08',
    minute: '00',
    period: 'AM',
  };

  if (!isoDate) return defaultParts;

  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return defaultParts;

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');

  const rawHours = parsed.getHours();
  const period: 'AM' | 'PM' = rawHours >= 12 ? 'PM' : 'AM';
  const hour12 = rawHours % 12 === 0 ? 12 : rawHours % 12;

  return {
    date: `${year}-${month}-${day}`,
    hour: String(hour12).padStart(2, '0'),
    minute: String(parsed.getMinutes()).padStart(2, '0'),
    period,
  };
}

interface DateTimeSelectorProps {
  dateLabel: string;
  timeLabel: string;
  value: DateTimeParts;
  minDate?: string;
  required?: boolean;
  onChange: (next: DateTimeParts) => void;
  onClear?: () => void;
}

export default function DateTimeSelector({
  dateLabel,
  timeLabel,
  value,
  minDate,
  required = false,
  onChange,
  onClear,
}: DateTimeSelectorProps) {
  const isTimeDisabled = !required && !value.date;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Date */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
            {dateLabel}
          </label>

          {!required && value.date && onClear && (
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer text-[10px] font-medium text-[#8b78ff] hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <input
          type="date"
          value={value.date}
          min={minDate}
          required={required}
          onChange={(event) => onChange({ ...value, date: event.target.value })}
          className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff]"
        />
      </div>

      {/* 12-Hour Time */}
      <div>
        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
          {timeLabel}
        </label>

        <div className="grid grid-cols-3 gap-2">
          <select
            value={value.hour}
            disabled={isTimeDisabled}
            onChange={(event) =>
              onChange({ ...value, hour: event.target.value })
            }
            className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {Array.from({ length: 12 }, (_, index) => {
              const hour = String(index + 1).padStart(2, '0');
              return (
                <option key={hour} value={hour}>
                  {hour}
                </option>
              );
            })}
          </select>

          <select
            value={value.minute}
            disabled={isTimeDisabled}
            onChange={(event) =>
              onChange({ ...value, minute: event.target.value })
            }
            className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {Array.from({ length: 60 }, (_, index) => {
              const minute = String(index).padStart(2, '0');
              return (
                <option key={minute} value={minute}>
                  {minute}
                </option>
              );
            })}
          </select>

          <select
            value={value.period}
            disabled={isTimeDisabled}
            onChange={(event) =>
              onChange({
                ...value,
                period: event.target.value as 'AM' | 'PM',
              })
            }
            className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
      </div>
    </div>
  );
}
