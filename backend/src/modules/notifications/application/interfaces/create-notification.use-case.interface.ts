import type { NotificationEntity } from '../../domain/entities/notification.entity';
import type { CreateNotificationInput } from '../dto/create-notificaiton.input';

export const CREATE_NOTIFICATION_USE_CASE = Symbol(
  'CREATE_NOTIFICATION_USE_CASE',
);

export interface ICreateNotificationUseCase {
  execute(input: CreateNotificationInput): Promise<NotificationEntity>;
}
