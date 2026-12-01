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
