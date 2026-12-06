import { Inject, Injectable, forwardRef } from '@nestjs/common';
import {
  REALTIME_EMITTER,
  type IRealtimeEmitter,
} from '../../../../infrastructure/realtime/realtime.port';
import {
  REALTIME_EVENTS,
  REALTIME_REDIS_KEYS,
} from '../../../../infrastructure/realtime/realtime.constants';
import { RedisService } from '../../../../infrastructure/redis/redis.service';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import { BookingStatus } from '../../../bookings/domain/enums/booking.enums';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import type { RideEntity } from '../../domain/entities/ride.entity';
import { RideStatus } from '../../domain/enums/ride.enums';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../domain/repositories/ride.repository';
import type { ICompleteRideUseCase } from '../interfaces/complete-ride.use-case.interface';

export class CompleteRideNotFoundOrNotOwnedError extends Error {
  constructor() {
    super('Ride not found or you do not have permission to complete it.');
    this.name = 'CompleteRideNotFoundOrNotOwnedError';
  }
}

export class RideCannotBeCompletedError extends Error {
  constructor() {
    super('Only an active (started) ride can be completed.');
    this.name = 'RideCannotBeCompletedError';
  }
}

@Injectable()
export class CompleteRideUseCase implements ICompleteRideUseCase {
  constructor(
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
    @Inject(forwardRef(() => BOOKING_REPOSITORY))
    private readonly _bookingRepository: IBookingRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
    private readonly _redisService: RedisService,
  ) {}

  async execute(driverId: string, rideId: string): Promise<RideEntity> {
    const ride = await this._rideRepository.findById(rideId);
    if (!ride || ride.driverId !== driverId) {
      throw new CompleteRideNotFoundOrNotOwnedError();
    }

    if (ride.status !== RideStatus.STARTED) {
      throw new RideCannotBeCompletedError();
    }
    const bookings = await this._bookingRepository.findByRideId(rideId);
    const acceptedPassengerIds = Array.from(
      new Set(
        bookings
          .filter((b) => b.status === BookingStatus.ACCEPTED)
          .map((b) => b.passengerId),
      ),
    );
    const completedAt = new Date();
    const completed = await this._rideRepository.completeRide(
      rideId,
      driverId,
      completedAt,
    );

    if (!completed) {
      throw new RideCannotBeCompletedError();
    }
    await this._bookingRepository.markAcceptedAsCompletedByRideId(rideId);

    this._redisService
      .delete(REALTIME_REDIS_KEYS.rideLocation(rideId))
      .catch(() => undefined);

    this._realtimeEmitter.emitToRide(
      rideId,
      REALTIME_EVENTS.RIDE_STATUS_UPDATE,
      {
        rideId: completed.id,
        status: completed.status,
        completedAt: completedAt.toString(),
      },
    );

    try {
      const routeLabel = `${completed.origin.name.split(',')[0]} → ${completed.destination.name.split(',')[0]}`;

      await Promise.allSettled(
        acceptedPassengerIds.map((passengerId) =>
          this._createNotificationUseCase.execute({
            recipientId: passengerId,
            actorId: driverId,
            category: NotificationCategory.RIDE,
            type: NotificationType.TRIP_COMPLETED,
            title: 'Trip Completed',
            body: `Your trip (${routeLabel}) has been marked completed. Thanks for riding with Ridezo!`,
            metadata: {
              rideId: completed.id,
              routeLabel,
              actionUrl: `/rides/${completed.id}/active`,
            },
          }),
        ),
      );
    } catch {
      // Do not fail trip completion if notification dispatch errors
    }

    return completed;
  }
}
