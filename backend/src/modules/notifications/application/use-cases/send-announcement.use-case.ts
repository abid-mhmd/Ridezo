import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Types } from 'mongoose';

import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import {
  NotificationCategory,
  NotificationType,
} from '../../domain/enums/notificaiton.enums';
import type { SendAnnouncementDto } from '../dto/send-anouncement.dto';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../interfaces/create-notification.use-case.interface';
import type {
  ISendAnnouncementUseCase,
  SendAnnouncementResult,
} from '../interfaces/admin-notifications.use-case.interface';

@Injectable()
export class SendAnnouncementUseCase implements ISendAnnouncementUseCase {
  constructor(
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
  ) {}

  async execute(
    adminId: string,
    dto: SendAnnouncementDto,
  ): Promise<SendAnnouncementResult> {
    const category = dto.category ?? NotificationCategory.SYSTEM;

    let recipientIds: string[] = [];

    if (dto.recipientId?.trim()) {
      const targetId = dto.recipientId.trim();
      if (!Types.ObjectId.isValid(targetId)) {
        throw new BadRequestException('Invalid recipient user ID.');
      }
      recipientIds = [targetId];
    } else {
      const { users } = await this._userRepository.listUsers({
        page: 1,
        limit: 500,
      });

      recipientIds = users
        .filter((u) => u.role !== 'admin' && u.accountStatus === 'active')
        .map((u) => u.id)
        .filter(Boolean);
    }

    const results = await Promise.allSettled(
      recipientIds.map((recipientId) =>
        this._createNotificationUseCase.execute({
          recipientId,
          actorId: adminId,
          category,
          type: NotificationType.SYSTEM_ANNOUNCEMENT,
          title: dto.title.trim(),
          body: dto.body.trim(),
          metadata: {
            actionUrl: '/notifications',
          },
        }),
      ),
    );

    const sentCount = results.filter((r) => r.status === 'fulfilled').length;

    return {
      targetedCount: recipientIds.length,
      sentCount,
    };
  }
}
