import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import { PaymentStatus, RefundStatus } from '../../domain/enums/peymens.enums';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../domain/repositories/payment.repository';
import type { RequestRefundDto } from '../dto/request-refund.dto';
import type { IRequestRefundUseCase } from '../interfaces/request-refund.use-case.interface';
import {
  BOOKING_REPOSITORY,
  IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import { BookingStatus } from '../../../bookings/domain/enums/booking.enums';

@Injectable()
export class RequestRefundUseCase implements IRequestRefundUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,
  ) {}

  async execute(
    paymentId: string,
    passengerId: string,
    dto: RequestRefundDto,
  ): Promise<PaymentEntity> {
    const payment = await this._paymentRepository.findById(paymentId);

    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }

    if (payment.passengerId !== passengerId) {
      throw new ForbiddenException(
        'You can only request a refund for your own payment.',
      );
    }

    if (payment.status !== PaymentStatus.PAID) {
      throw new BadRequestException(
        'Refunds can only be requested for completed payments.',
      );
    }

    if (payment.refund.status !== RefundStatus.NONE) {
      throw new ConflictException(
        'A refund request already exists for this payment.',
      );
    }
    const booking = await this._bookingRepository.findById(payment.bookingId);
    if (
      booking &&
      booking.status !== BookingStatus.CANCELLED &&
      booking.status !== BookingStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'Please cancel your booking first to automatically initiate a refund.',
      );
    }

    const updated = await this._paymentRepository.requestRefund(payment.id, {
      amount: payment.amount,
      reason: dto.reason.trim(),
      requestedBy: passengerId,
      requestedAt: new Date(),
    });

    if (!updated) {
      throw new ConflictException(
        'Payment refund state changed concurrently. Please refresh.',
      );
    }
    const routeLabel = `${updated.routeSnapshot.originName.split(',')[0]} → ${updated.routeSnapshot.destinationName.split(',')[0]}`;

    void this._createNotificationUseCase
      .execute({
        recipientId: passengerId,
        actorId: passengerId,
        category: NotificationCategory.PAYMENT,
        type: NotificationType.PAYMENT_UPDATE,
        title: 'Refund Request Submitted',
        body: `Your refund request of ₹${updated.amount.toLocaleString('en-IN')} for ${routeLabel} is under admin review.`,
        metadata: {
          rideId: updated.rideId,
          bookingId: updated.bookingId,
          routeLabel,
          actionUrl: '/payments',
        },
      })
      .catch(() => undefined);

    return updated;
  }
}
