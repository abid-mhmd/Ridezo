import { Inject, Injectable } from '@nestjs/common';
import { REALTIME_EVENTS } from '../../../../infrastructure/realtime/realtime.constants';
import {
  REALTIME_EMITTER,
  type IRealtimeEmitter,
} from '../../../../infrastructure/realtime/realtime.port';
import {
  NOTIFICATION_REPOSITORY,
  type INotificationRepository,
} from '../../domain/respositories/notification.repository';
import type {
  IMarkAllNotificationsReadUseCase,
  MarkAllNotificationsReadResult,
} from '../interfaces/mark-all-notification-read.use-case.interface';

@Injectable()
export class MarkAllNotificationsReadUseCase implements IMarkAllNotificationsReadUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly _notificationRepository: INotificationRepository,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
  ) {}

  async execute(userId: string): Promise<MarkAllNotificationsReadResult> {
    const updatedCount = await this._notificationRepository.markAllAsRead(
      userId,
      new Date(),
    );

    this._realtimeEmitter.emitToUser(
      userId,
      REALTIME_EVENTS.NOTIFICATION_UNREAD_COUNT,
      { unreadCount: 0 },
    );
    return { updatedCount, unreadCount: 0 };
  }
}
