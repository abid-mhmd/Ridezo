import type { NotificationItem } from '../types/notification.types';

export interface NotificationGroup {
  label: 'TODAY' | 'YESTERDAY' | 'EARLIER THIS WEEK' | 'OLDER';
  items: NotificationItem[];
}

export function groupNotificationsByDate(
  items: NotificationItem[],
): NotificationGroup[] {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const buckets: Record<NotificationGroup['label'], NotificationItem[]> = {
    TODAY: [],
    YESTERDAY: [],
    'EARLIER THIS WEEK': [],
    OLDER: [],
  };

  for (const item of items) {
    const timestamp = new Date(item.createdAt).getTime();

    if (timestamp >= startOfToday) {
      buckets.TODAY.push(item);
    } else if (timestamp >= startOfYesterday) {
      buckets.YESTERDAY.push(item);
    } else if (timestamp >= startOfWeek) {
      buckets['EARLIER THIS WEEK'].push(item);
    } else {
      buckets.OLDER.push(item);
    }
  }

  return (Object.keys(buckets) as NotificationGroup['label'][])
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }));
}

export function formatNotificationTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
