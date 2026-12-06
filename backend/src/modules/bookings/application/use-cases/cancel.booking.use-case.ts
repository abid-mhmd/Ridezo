import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../domain/repositories/booking.repository';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
import { BookingStatus } from '../../domain/enums/booking.enums';
import type { BookingEntity } from '../../domain/entities/booking.entity';
import type { ICancelBookingUseCase } from '../interfaces/cancel-booking.use-case.interface';
import {
  CREATE_NOTIFICATION_USE_CASE,
  ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';

@Injectable()
export class CancelBookingUseCase implements ICancelBookingUseCase {
  constructor(
    @Inject(BOOKING_REPOSITORY)
    private readonly bookingRepository: IBookingRepository,
    @Inject(RIDE_REPOSITORY)
    private readonly rideRepository: IRideRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    bookingId: string,
    passengerId: string,
  ): Promise<BookingEntity> {
    const booking = await this.bookingRepository.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.passengerId !== passengerId) {
      throw new ForbiddenException('You can only cancel your own bookings.');
    }

    if (
      booking.status !== BookingStatus.PENDING &&
      booking.status !== BookingStatus.ACCEPTED
    ) {
      throw new BadRequestException('This booking can no longer be cancelled.');
    }

    const updated = await this.bookingRepository.updateStatus(
      booking.id,
      booking.status,
      { status: BookingStatus.CANCELLED },
    );

    if (!updated) {
      throw new BadRequestException(
        'Booking status changed concurrently. Please refresh and try again.',
      );
    }

    // Atomically restore seats to the ride
    await this.rideRepository.releaseSeats(
      booking.rideId,
      booking.seatsRequested,
    );
    const routeLabel = `${booking.rideSnapshot.origin.name.split(',')[0]} → ${booking.rideSnapshot.destination.name.split(',')[0]}`;

    void this._createNotificationUseCase
      .execute({
        recipientId: booking.driverId,
        actorId: passengerId,
        category: NotificationCategory.BOOKING,
        type: NotificationType.BOOKING_CANCELLED,
        title: 'Booking Cancelled by Passenger',
        body: `A passenger cancelled their booking for ${routeLabel}. ${booking.seatsRequested} seat${booking.seatsRequested > 1 ? 's have' : ' has'} been released back to your ride.`,
        metadata: {
          rideId: booking.rideId,
          bookingId: booking.id,
          routeLabel,
          actionUrl: `/rides/${booking.rideId}/host`,
        },
      })
      .catch(() => undefined);

    return updated;
  }
}
