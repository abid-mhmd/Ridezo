import { Inject, Injectable } from '@nestjs/common';

import { REALTIME_EVENTS } from '../../../../infrastructure/realtime/realtime.constants';
import {
  REALTIME_EMITTER,
  type IRealtimeEmitter,
} from '../../../../infrastructure/realtime/realtime.port';
import type { NotificationEntity } from '../../domain/entities/notification.entity';
import {
  NOTIFICATION_REPOSITORY,
  type INotificationRepository,
} from '../../domain/respositories/notification.repository';
import type { CreateNotificationInput } from '../dto/create-notificaiton.input';
import type { ICreateNotificationUseCase } from '../interfaces/create-notification.use-case.interface';

@Injectable()
export class CreateNotificationUseCase implements ICreateNotificationUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly _notificationRepository: INotificationRepository,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
  ) {}

  async execute(input: CreateNotificationInput): Promise<NotificationEntity> {
    const notification = await this._notificationRepository.create({
      recipientId: input.recipientId,
      actorId: input.actorId ?? null,
      category: input.category,
      type: input.type,
      title: input.title,
      body: input.body,
      metadata: input.metadata ?? {},
      channel: input.channel,
    });

    const unreadCount =
      await this._notificationRepository.countUnreadByRecipient(
        input.recipientId,
      );

    this._realtimeEmitter.emitToUser(
      input.recipientId,
      REALTIME_EVENTS.NOTIFICATION_NEW,
      notification,
    );
    this._realtimeEmitter.emitToUser(
      input.recipientId,
      REALTIME_EVENTS.NOTIFICATION_UNREAD_COUNT,
      { unreadCount },
    );

    return notification;
  }
}
