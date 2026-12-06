import { Inject, Injectable, forwardRef } from '@nestjs/common';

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
import { RIDE_REPOSITORY } from '../../domain/repositories/ride.repository';
import type { IRideRepository } from '../../domain/repositories/ride.repository';
import { RideStatus } from '../../domain/enums/ride.enums';
import type { ICancelRideUseCase } from '../interfaces/cancel-ride.use-case';

export class RideNotFoundOrNotOwnedError extends Error {
  constructor() {
    super('Ride not found or you do not have permission to cancel it.');
    this.name = 'RideNotFoundOrNotOwnedError';
  }
}

export class RideCannotBeCancelledError extends Error {
  constructor() {
    super('This ride cannot be cancelled.');
    this.name = 'RideCannotBeCancelledError';
  }
}

@Injectable()
export class CancelRideUseCase implements ICancelRideUseCase {
  constructor(
    @Inject(RIDE_REPOSITORY)
    private readonly rideRepository: IRideRepository,
    @Inject(forwardRef(() => BOOKING_REPOSITORY))
    private readonly bookingRepository: IBookingRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(driverId: string, rideId: string): Promise<void> {
    // 1. Find the ride.
    const ride = await this.rideRepository.findById(rideId);

    if (!ride || ride.driverId !== driverId) {
      throw new RideNotFoundOrNotOwnedError();
    }

    // 2. Check whether cancellation is allowed.
    const cancellableStatuses = [RideStatus.SCHEDULED, RideStatus.FULL];

    if (!cancellableStatuses.includes(ride.status)) {
      throw new RideCannotBeCancelledError();
    }

    // 3. Cancel the ride.
    const cancelled = await this.rideRepository.cancel(rideId, driverId);

    // 4. Handle cases where the ride changed before cancellation.
    if (!cancelled) {
      throw new RideCannotBeCancelledError();
    }

    // 5. Notify passengers who had pending or accepted bookings on this ride.
    try {
      const bookings = await this.bookingRepository.findByRideId(rideId);
      const activePassengerIds = Array.from(
        new Set(
          bookings
            .filter(
              (b) =>
                b.status === BookingStatus.PENDING ||
                b.status === BookingStatus.ACCEPTED,
            )
            .map((b) => b.passengerId),
        ),
      );

      const routeLabel = `${ride.origin.name.split(',')[0]} → ${ride.destination.name.split(',')[0]}`;

      await Promise.allSettled(
        activePassengerIds.map((passengerId) =>
          this.createNotificationUseCase.execute({
            recipientId: passengerId,
            actorId: driverId,
            category: NotificationCategory.RIDE,
            type: NotificationType.RIDE_CANCELLED,
            title: 'Ride Cancelled by Driver',
            body: `Your driver cancelled the ride (${routeLabel}) scheduled for ${new Date(ride.departureTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.`,
            metadata: {
              rideId: ride.id,
              routeLabel,
              actionUrl: '/my-rides',
            },
          }),
        ),
      );
    } catch {
      // Do not fail ride cancellation if notification delivery encounters an issue
    }
  }
}
