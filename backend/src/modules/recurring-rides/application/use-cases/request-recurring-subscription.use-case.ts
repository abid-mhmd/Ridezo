import {
  BadRequestException,
  ConflictException,
  Inject,
  NotFoundException,
} from '@nestjs/common';
import {
  RecurringRideStatus,
  RecurringSubscriptionStatus,
} from '../../domain/enums/recurring-ride.enums';
import {
  RECURRING_RIDE_REPOSITORY,
  type IRecurringRideRepository,
} from '../../domain/repositories/recurring-ride.repository';
import {
  RECURRING_SUBSCRIPTION_REPOSITORY,
  type IRecurringSubscriptionRepository,
} from '../../domain/repositories/recurring-subscription.repository';
import type { CreateRecurringSubscriptionDto } from '../dto/create-recurrring-subscription.dto';
import type { IRequestRecurringSubscriptionUseCase } from '../interfaces/request-recurring-subscription.use-case.interface';
import { RecurringSubscriptionEntity } from '../../domain/entities/recurring-subscription.entity';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';

export class RequestRecurringSubscriptionUseCase implements IRequestRecurringSubscriptionUseCase {
  constructor(
    @Inject(RECURRING_RIDE_REPOSITORY)
    private readonly _recurringRideRepository: IRecurringRideRepository,
    @Inject(RECURRING_SUBSCRIPTION_REPOSITORY)
    private readonly _subscriptionRepository: IRecurringSubscriptionRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    scheduleId: string,
    passengerId: string,
    dto: CreateRecurringSubscriptionDto,
  ): Promise<RecurringSubscriptionEntity> {
    const schedule = await this._recurringRideRepository.findById(scheduleId);
    if (!schedule) {
      throw new NotFoundException('Recurring ride schedule not found.');
    }
    if (schedule.status !== RecurringRideStatus.ACTIVE) {
      throw new BadRequestException('This recurring schedule is not active.');
    }
    if (schedule.driverId === passengerId) {
      throw new BadRequestException(
        'You cannot subscribe to your own recurring ride.',
      );
    }
    if (dto.seatsRequested > schedule.totalSeats) {
      throw new BadRequestException(
        `Cannot request more than ${schedule.totalSeats} seat(s).`,
      );
    }
    const scheduleDaySet = new Set(schedule.daysOfWeek);
    const uniqueDays = [...new Set(dto.daysOfWeek)].sort((a, b) => a - b);
    const hasInvalidDay = uniqueDays.some((day) => !scheduleDaySet.has(day));
    if (hasInvalidDay) {
      throw new BadRequestException(
        'Requested days must be within the driver’s operating days.',
      );
    }

    const existing =
      await this._subscriptionRepository.findActiveByPassengerAndSchedule(
        passengerId,
        scheduleId,
      );
    if (existing) {
      throw new ConflictException(
        'You already have an active or pending recurring request for this schedule.',
      );
    }

    const created = await this._subscriptionRepository.create({
      recurringRideId: schedule.id,
      passengerId,
      driverId: schedule.driverId,
      seatsRequested: dto.seatsRequested,
      daysOfWeek: uniqueDays,
      message: dto.message?.trim() ?? '',
      status: RecurringSubscriptionStatus.PENDING,
    });

    try {
      const originLabel = schedule.origin?.name?.split(',')[0]?.trim();
      const destinationLabel = schedule.destination?.name
        ?.split(',')[0]
        ?.trim();
      const routeLabel =
        originLabel && destinationLabel
          ? `${originLabel} → ${destinationLabel}`
          : undefined;

      await this._createNotificationUseCase.execute({
        recipientId: schedule.driverId,
        actorId: passengerId,
        category: NotificationCategory.BOOKING,
        type: NotificationType.RECURRING_SUBSCRIPTION_REQUESTED,
        title: 'New Recurring Commute Request',
        body: `A passenger requested ${dto.seatsRequested} recurring seat${dto.seatsRequested > 1 ? 's' : ''}${routeLabel ? ` on ${routeLabel}` : ''}.`,
        metadata: {
          recurringRideId: schedule.id,
          ...(routeLabel ? { routeLabel } : {}),
          actionUrl: `/recurring-rides/${schedule.id}`,
        },
      });
    } catch {
      // Do not fail subscription creation if notification dispatch fails
    }

    return created;
  }
}
