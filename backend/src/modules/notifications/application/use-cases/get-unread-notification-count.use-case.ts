import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_REPOSITORY,
  type INotificationRepository,
} from '../../domain/respositories/notification.repository';
import type { IGetUnreadNotificationCountUseCase } from '../interfaces/get-unread-notification-count.use-case.intreface';

@Injectable()
export class GetUnreadNotificationCountUseCase implements IGetUnreadNotificationCountUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly _notificaitonRepository: INotificationRepository,
  ) {}

  async execute(userId: string): Promise<number> {
    return this._notificaitonRepository.countUnreadByRecipient(userId);
  }
}
