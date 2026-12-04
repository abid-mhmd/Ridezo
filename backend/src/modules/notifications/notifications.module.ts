import { Module } from '@nestjs/common';
import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { UsersModule } from '../users/users.module';
import { CREATE_NOTIFICATION_USE_CASE } from './application/interfaces/create-notification.use-case.interface';
import { GET_UNREAD_NOTIFICATION_COUNT_USE_CASE } from './application/interfaces/get-unread-notification-count.use-case.intreface';
import { LIST_NOTIFICATIONS_USE_CASE } from './application/interfaces/list-notification.use-case.interface';
import { MARK_ALL_NOTIFICATIONS_READ_USE_CASE } from './application/interfaces/mark-all-notification-read.use-case.interface';
import { MARK_NOTIFICATION_READ_USE_CASE } from './application/interfaces/mark-notification-read.use-case.interface';
import { CreateNotificationUseCase } from './application/use-cases/create-notification.use-case';
import { GetUnreadNotificationCountUseCase } from './application/use-cases/get-unread-notification-count.use-case';
import { ListNotificationsUseCase } from './application/use-cases/list-notification.use-case';
import { MarkAllNotificationsReadUseCase } from './application/use-cases/mark-all-notification-read.use-case';
import { MarkNotificationReadUseCase } from './application/use-cases/mark.notification-read.use-case';
import { NOTIFICATION_REPOSITORY } from './domain/respositories/notification.repository';
import { MongooseNotificationRepository } from './infrastructure/persistence/mongoose/mongoose-notification.repository';
import {
  Notification,
  NotificationSchema,
} from './infrastructure/persistence/mongoose/notification.schema';
import { NotificationsController } from './presentation/notifications.controller';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
    ]),
    SecurityModule,
    UsersModule,
  ],
  controllers: [NotificationsController],
  providers: [
    {
      provide: NOTIFICATION_REPOSITORY,
      useClass: MongooseNotificationRepository,
    },
    {
      provide: CREATE_NOTIFICATION_USE_CASE,
      useClass: CreateNotificationUseCase,
    },
    {
      provide: LIST_NOTIFICATIONS_USE_CASE,
      useClass: ListNotificationsUseCase,
    },
    {
      provide: GET_UNREAD_NOTIFICATION_COUNT_USE_CASE,
      useClass: GetUnreadNotificationCountUseCase,
    },
    {
      provide: MARK_NOTIFICATION_READ_USE_CASE,
      useClass: MarkNotificationReadUseCase,
    },
    {
      provide: MARK_ALL_NOTIFICATIONS_READ_USE_CASE,
      useClass: MarkAllNotificationsReadUseCase,
    },
  ],
  exports: [CREATE_NOTIFICATION_USE_CASE, NOTIFICATION_REPOSITORY],
})
export class NotificationsModule {}
