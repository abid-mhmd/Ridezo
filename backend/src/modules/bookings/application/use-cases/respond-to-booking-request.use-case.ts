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
import type { RespondBookingRequestDto } from '../dto/respond-booking-request.dto';
import type { IRespondToBookingRequestUseCase } from '../interfaces/respond-to-booking-request.use-case.interface';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';

@Injectable()
export class RespondToBookingRequestUseCase implements IRespondToBookingRequestUseCase {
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
    driverId: string,
    dto: RespondBookingRequestDto,
  ): Promise<BookingEntity> {
    const booking = await this.bookingRepository.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking request not found.');
    }

    if (booking.driverId !== driverId) {
      throw new ForbiddenException(
        'Only the ride driver can respond to this booking request.',
      );
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException(
        'This booking request has already been processed.',
      );
    }

    const nextStatus =
      dto.decision === 'accepted'
        ? BookingStatus.ACCEPTED
        : BookingStatus.REJECTED;

    const updated = await this.bookingRepository.updateStatus(
      booking.id,
      BookingStatus.PENDING,
      {
        status: nextStatus,
        ...(dto.decision === 'rejected' && {
          rejectionReason:
            dto.rejectionReason?.trim() || 'Declined by the driver.',
        }),
      },
    );

    if (!updated) {
      throw new BadRequestException(
        'Booking request status changed concurrently. Please refresh.',
      );
    }

    // If rejected, release the reserved seats back to the ride
    if (dto.decision === 'rejected') {
      await this.rideRepository.releaseSeats(
        booking.rideId,
        booking.seatsRequested,
      );
    }
    const isAccepted = dto.decision === 'accepted';
    const routeLabel = `${booking.rideSnapshot.origin.name.split(',')[0]} → ${booking.rideSnapshot.destination.name.split(',')[0]}`;

    void this._createNotificationUseCase
      .execute({
        recipientId: booking.passengerId,
        actorId: driverId,
        category: NotificationCategory.BOOKING,
        type: isAccepted
          ? NotificationType.BOOKING_ACCEPTED
          : NotificationType.BOOKING_REJECTED,
        title: isAccepted
          ? 'Booking Request Accepted'
          : 'Booking Request Declined',
        body: isAccepted
          ? `Your request for ${booking.seatsRequested} seat${booking.seatsRequested > 1 ? 's' : ''} on ${routeLabel} has been accepted.`
          : `Your booking request for ${routeLabel} was declined.${updated.rejectionReason ? ` Reason: ${updated.rejectionReason}` : ''}`,
        metadata: {
          rideId: booking.rideId,
          bookingId: booking.id,
          routeLabel,
          actionUrl: `/bookings/${booking.id}`,
        },
      })
      .catch(() => undefined);

    return updated;
  }
}
