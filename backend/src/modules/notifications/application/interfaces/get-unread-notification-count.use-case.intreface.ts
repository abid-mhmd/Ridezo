export const GET_UNREAD_NOTIFICATION_COUNT_USE_CASE = Symbol(
  'GET_UNREAD_NOTIFICATION_COUNT_USE_CASE',
);

export interface IGetUnreadNotificationCountUseCase {
  execute(userId: string): Promise<number>;
}
