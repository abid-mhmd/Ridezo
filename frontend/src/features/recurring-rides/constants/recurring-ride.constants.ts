import type {
  RecurringRideStatus,
  RecurringSubscriptionStatus,
} from '../types/recurring-ride.types';

export const WEEKDAYS = [
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
  { value: 0, short: 'Sun', label: 'Sunday' },
] as const;

export const RECURRING_STATUS_STYLES: Record<
  RecurringRideStatus,
  { label: string; classes: string }
> = {
  active: {
    label: 'Active',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  paused: {
    label: 'Paused',
    classes: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'border-red-500/30 bg-red-500/10 text-red-300',
  },
};

export const SUBSCRIPTION_STATUS_STYLES: Record<
  RecurringSubscriptionStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: 'Approval Pending',
    classes: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  approved: {
    label: 'Approved',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  rejected: {
    label: 'Declined',
    classes: 'border-red-500/30 bg-red-500/10 text-red-300',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
  },
};

export function formatTime12h(timeHHmm: string): string {
  const [hoursStr, minutesStr] = timeHHmm.split(':');
  const hours = Number(hoursStr);
  if (Number.isNaN(hours) || !minutesStr) return timeHHmm;
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hour12).padStart(2, '0')}:${minutesStr} ${period}`;
}

export function formatDaysShort(days: number[]): string {
  const daySet = new Set(days);
  return WEEKDAYS.filter((d) => daySet.has(d.value))
    .map((d) => d.short)
    .join(' · ');
}
