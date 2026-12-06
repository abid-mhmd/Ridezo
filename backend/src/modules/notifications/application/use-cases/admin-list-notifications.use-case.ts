import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_REPOSITORY,
  type INotificationRepository,
} from '../../domain/respositories/notification.repository';
import type { AdminListNotificationsQueryDto } from '../dto/admin-list-notification-query.dto';
import type {
  AdminListNotificationsOutput,
  IAdminListNotificationsUseCase,
} from '../interfaces/admin-notifications.use-case.interface';

@Injectable()
export class AdminListNotificationsUseCase implements IAdminListNotificationsUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly _notificationRepository: INotificationRepository,
  ) {}

  async execute(
    query: AdminListNotificationsQueryDto,
  ): Promise<AdminListNotificationsOutput> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 15;

    const result = await this._notificationRepository.findAll({
      page,
      limit,
      search: query.search,
      category: query.category,
      deliveryStatus: query.deliveryStatus,
      unreadOnly: query.unreadOnly,
    });

    return {
      ...result,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit) || 1,
    };
  }
}
