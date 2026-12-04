export const MARK_ALL_NOTIFICATIONS_READ_USE_CASE = Symbol(
  'MARK_ALL_NOTIFICATIONS_READ_USE_CASE',
);

export interface MarkAllNotificationsReadResult {
  updatedCount: number;
  unreadCount: number;
}

export interface IMarkAllNotificationsReadUseCase {
  execute(userId: string): Promise<MarkAllNotificationsReadResult>;
}
