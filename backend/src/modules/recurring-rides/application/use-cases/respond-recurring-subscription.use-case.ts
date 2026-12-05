import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RecurringSubscriptionStatus } from '../../domain/enums/recurring-ride.enums';
import {
  RECURRING_SUBSCRIPTION_REPOSITORY,
  type IRecurringSubscriptionRepository,
} from '../../domain/repositories/recurring-subscription.repository';
import type { RespondRecurringSubscriptionDto } from '../dto/respond-recurring-subscription.dto';
import type { IRespondRecurringSubscriptionUseCase } from '../interfaces/respond-recurring-subscription.use-case.interface';
import { RecurringSubscriptionEntity } from '../../domain/entities/recurring-subscription.entity';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  RECURRING_RIDE_REPOSITORY,
  type IRecurringRideRepository,
} from '../../domain/repositories/recurring-ride.repository';

@Injectable()
export class RespondRecurringSubscriptionUseCase implements IRespondRecurringSubscriptionUseCase {
  constructor(
    @Inject(RECURRING_SUBSCRIPTION_REPOSITORY)
    private readonly _subscriptionRepository: IRecurringSubscriptionRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
    @Inject(RECURRING_RIDE_REPOSITORY)
    private readonly _recurringRideRepository: IRecurringRideRepository,
  ) {}
  async execute(
    subscriptionId: string,
    driverId: string,
    dto: RespondRecurringSubscriptionDto,
  ): Promise<RecurringSubscriptionEntity> {
    const subscription =
      await this._subscriptionRepository.findById(subscriptionId);
    if (!subscription) {
      throw new NotFoundException('Recurring subscription request not found.');
    }
    if (subscription.driverId !== driverId) {
      throw new ForbiddenException(
        'Only the schedule owner can respond to this request.',
      );
    }
    if (subscription.status !== RecurringSubscriptionStatus.PENDING) {
      throw new BadRequestException(
        'Only pending subscription requests can be updated.',
      );
    }
    const updated = await this._subscriptionRepository.updateStatus(
      subscriptionId,
      dto.status,
      dto.rejectionReason?.trim(),
    );
    if (!updated) {
      throw new NotFoundException('Recurring subscription request not found.');
    }

    try {
      const isApproved =
        updated.status === RecurringSubscriptionStatus.APPROVED;
      const schedule = this._recurringRideRepository
        ? await this._recurringRideRepository.findById(updated.recurringRideId)
        : null;
      const routeLabel = schedule
        ? `${schedule.origin.name.split(',')[0]} → ${schedule.destination.name.split(',')[0]}`
        : undefined;

      await this._createNotificationUseCase.execute({
        recipientId: updated.passengerId,
        actorId: driverId,
        category: NotificationCategory.BOOKING,
        type: isApproved
          ? NotificationType.RECURRING_SUBSCRIPTION_APPROVED
          : NotificationType.RECURRING_SUBSCRIPTION_REJECTED,
        title: isApproved
          ? 'Recurring Commute Approved'
          : 'Recurring Commute Declined',
        body: isApproved
          ? `Your recurring commute request for ${updated.seatsRequested} seat${updated.seatsRequested > 1 ? 's' : ''}${routeLabel ? ` (${routeLabel})` : ''} has been approved.`
          : `Your recurring commute request${routeLabel ? ` for ${routeLabel}` : ''} was declined.${updated.rejectionReason ? ` Reason: ${updated.rejectionReason}` : ''}`,
        metadata: {
          recurringRideId: updated.recurringRideId,
          ...(routeLabel ? { routeLabel } : {}),
          actionUrl: `/recurring-rides/${updated.recurringRideId}`,
        },
      });
    } catch {
      // Do not fail subscription response if notification fails
    }
    return updated;
  }
}
