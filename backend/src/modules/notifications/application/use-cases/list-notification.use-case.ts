import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_REPOSITORY,
  type INotificationRepository,
} from '../../domain/respositories/notification.repository';
import type { ListNotificationsQueryDto } from '../dto/list-notification-query.dto';
import type {
  IListNotificationsUseCase,
  ListNotificationsResult,
} from '../interfaces/list-notification.use-case.interface';

@Injectable()
export class ListNotificationsUseCase implements IListNotificationsUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly _notificationRepository: INotificationRepository,
  ) {}
  async execute(
    userId: string,
    query: ListNotificationsQueryDto,
  ): Promise<ListNotificationsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const result = await this._notificationRepository.findByRecipient({
      recipientId: userId,
      category: query.category,
      unreadOnly: query.unreadOnly,
      page,
      limit,
    });
    return {
      items: result.items,
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
      unreadCount: result.unreadCount,
      categoryCounts: result.categoryCounts,
    };
  }
}
