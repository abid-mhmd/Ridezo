import { Inject, Injectable, NotFoundException } from '@nestjs/common';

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
  IMarkNotificationReadUseCase,
  MarkNotificationReadResult,
} from '../interfaces/mark-notification-read.use-case.interface';

@Injectable()
export class MarkNotificationReadUseCase implements IMarkNotificationReadUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly _notificationRepostiory: INotificationRepository,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
  ) {}

  async execute(
    userId: string,
    notificationId: string,
  ): Promise<MarkNotificationReadResult> {
    const notification = await this._notificationRepostiory.markAsRead(
      notificationId,
      userId,
      new Date(),
    );
    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }
    const unreadCount =
      await this._notificationRepostiory.countUnreadByRecipient(userId);

    this._realtimeEmitter.emitToUser(
      userId,
      REALTIME_EVENTS.NOTIFICATION_UNREAD_COUNT,
      { unreadCount },
    );
    return { notification, unreadCount };
  }
}
