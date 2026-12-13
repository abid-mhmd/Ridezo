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
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../../payments/domain/repositories/payment.repository';
import {
  PaymentStatus,
  RefundStatus,
} from '../../../payments/domain/enums/peymens.enums';

@Injectable()
export class CancelBookingUseCase implements ICancelBookingUseCase {
  constructor(
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,

    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,

    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,

    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    bookingId: string,
    passengerId: string,
  ): Promise<BookingEntity> {
    const booking = await this._bookingRepository.findById(bookingId);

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

    const updated = await this._bookingRepository.updateStatus(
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
    await this._rideRepository.releaseSeats(
      booking.rideId,
      booking.seatsRequested,
    );

    const routeLabel = `${booking.rideSnapshot.origin.name.split(',')[0]} → ${booking.rideSnapshot.destination.name.split(',')[0]}`;

    // Automatically open a refund request if this booking was already paid
    const paidPayment = await this._paymentRepository.findPaidByBookingId(
      booking.id,
    );

    if (
      paidPayment &&
      paidPayment.status === PaymentStatus.PAID &&
      paidPayment.refund.status === RefundStatus.NONE
    ) {
      await this._paymentRepository.requestRefund(paidPayment.id, {
        amount: paidPayment.amount,
        reason: 'Booking cancelled by passenger.',
        requestedBy: passengerId,
        requestedAt: new Date(),
      });

      void this._createNotificationUseCase
        .execute({
          recipientId: passengerId,
          actorId: passengerId,
          category: NotificationCategory.PAYMENT,
          type: NotificationType.PAYMENT_UPDATE,
          title: 'Refund Request Initiated',
          body: `Your booking for ${routeLabel} was cancelled. A refund request of ₹${paidPayment.amount.toLocaleString('en-IN')} has been sent for admin approval.`,
          metadata: {
            rideId: booking.rideId,
            bookingId: booking.id,
            routeLabel,
            actionUrl: `/bookings/${booking.id}`,
          },
        })
        .catch(() => undefined);
    }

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
