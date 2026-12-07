import { Inject, Injectable, forwardRef } from '@nestjs/common';

import {
  REALTIME_EMITTER,
  type IRealtimeEmitter,
} from '../../../../infrastructure/realtime/realtime.port';
import { REALTIME_EVENTS } from '../../../../infrastructure/realtime/realtime.constants';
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
import type { IStartRideUseCase } from '../interfaces/start-ride.use-case.interface';

export class StartRideNotFoundOrNotOwnedError extends Error {
  constructor() {
    super('Ride not found or you do not have permission to start it.');
    this.name = 'StartRideNotFoundOrNotOwnedError';
  }
}

export class RideCannotBeStartedError extends Error {
  constructor() {
    super('Only scheduled or full rides can be started.');
    this.name = 'RideCannotBeStartedError';
  }
}

@Injectable()
export class StartRideUseCase implements IStartRideUseCase {
  constructor(
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
    @Inject(forwardRef(() => BOOKING_REPOSITORY))
    private readonly _bookingRepository: IBookingRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
  ) {}

  async execute(driverId: string, rideId: string): Promise<RideEntity> {
    const ride = await this._rideRepository.findById(rideId);

    if (!ride || ride.driverId !== driverId) {
      throw new StartRideNotFoundOrNotOwnedError();
    }

    if (
      ride.status !== RideStatus.SCHEDULED &&
      ride.status !== RideStatus.FULL
    ) {
      throw new RideCannotBeStartedError();
    }

    const startedAt = new Date();
    const started = await this._rideRepository.startRide(
      rideId,
      driverId,
      startedAt,
    );

    if (!started) {
      throw new RideCannotBeStartedError();
    }

    this._realtimeEmitter.emitToRide(
      rideId,
      REALTIME_EVENTS.RIDE_STATUS_UPDATE,
      {
        rideId: started.id,
        status: started.status,
        startedAt: startedAt.toISOString(),
      },
    );

    try {
      const bookings = await this._bookingRepository.findByRideId(rideId);
      const acceptedPassengerIds = Array.from(
        new Set(
          bookings
            .filter((b) => b.status === BookingStatus.ACCEPTED)
            .map((b) => b.passengerId),
        ),
      );

      const routeLabel = `${started.origin.name.split(',')[0]} → ${started.destination.name.split(',')[0]}`;

      await Promise.allSettled(
        acceptedPassengerIds.map((passengerId) =>
          this._createNotificationUseCase.execute({
            recipientId: passengerId,
            actorId: driverId,
            category: NotificationCategory.RIDE,
            type: NotificationType.TRIP_STARTED,
            title: 'Your Trip Has Started',
            body: `Your driver has started the trip (${routeLabel}). Open Active Trip to track live location and ETA.`,
            metadata: {
              rideId: started.id,
              routeLabel,
              actionUrl: `/rides/${started.id}/active`,
            },
          }),
        ),
      );
    } catch {
      // Do not fail trip start if notification dispatch errors
    }

    return started;
  }
}
