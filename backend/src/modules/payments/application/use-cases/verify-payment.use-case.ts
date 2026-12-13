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
import { PaymentStatus } from '../../domain/enums/peymens.enums';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../domain/repositories/payment.repository';
import type { VerifyPaymentDto } from '../dto/verify-payment.dto';
import type { IVerifyPaymentUseCase } from '../interfaces/verify-payment.use-case.interface';
import {
  PAYMENT_GATEWAY,
  type IPaymentGateway,
} from '../ports/payment-gateway.port';

@Injectable()
export class VerifyPaymentUseCase implements IVerifyPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(PAYMENT_GATEWAY)
    private readonly _paymentGateway: IPaymentGateway,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    passengerId: string,
    dto: VerifyPaymentDto,
  ): Promise<PaymentEntity> {
    const payment = await this._paymentRepository.findByOrderId(dto.orderId);
    if (!payment) {
      throw new NotFoundException('Payment order not found.');
    }

    if (payment.passengerId !== passengerId) {
      throw new ForbiddenException(
        'You are not authorized to verify this payment.',
      );
    }

    if (payment.status === PaymentStatus.PAID) {
      return payment;
    }

    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        'This payment order is no longer pending verification.',
      );
    }
    const isValid = this._paymentGateway.verifySignature({
      orderId: dto.orderId,
      paymentId: dto.paymentId,
      signature: dto.signature,
    });

    if (!isValid) {
      await this._paymentRepository.markAsFailed(
        payment.id,
        'Invalid payment signature.',
      );
      throw new BadRequestException('Payment signature verification failed.');
    }
    const updated = await this._paymentRepository.markAsPaid(
      payment.id,
      dto.paymentId,
      new Date(),
    );
    if (!updated) {
      const latest = await this._paymentRepository.findById(payment.id);
      if (latest?.status === PaymentStatus.PAID) {
        return latest;
      }
      throw new ConflictException(
        'Payment status changed concurrently. Please refresh.',
      );
    }
    const routeLabel = `${updated.routeSnapshot.originName.split(',')[0]} → ${updated.routeSnapshot.destinationName.split(',')[0]}`;
    void Promise.all([
      this._createNotificationUseCase.execute({
        recipientId: updated.passengerId,
        actorId: passengerId,
        category: NotificationCategory.PAYMENT,
        type: NotificationType.PAYMENT_UPDATE,
        title: 'Payment Successful',
        body: `Your payment of ₹${updated.amount.toLocaleString('en-IN')} for ${routeLabel} is confirmed.`,
        metadata: {
          rideId: updated.rideId,
          bookingId: updated.bookingId,
          routeLabel,
          actionUrl: `/bookings/${updated.bookingId}`,
        },
      }),
      this._createNotificationUseCase.execute({
        recipientId: updated.driverId,
        actorId: passengerId,
        category: NotificationCategory.PAYMENT,
        type: NotificationType.PAYMENT_UPDATE,
        title: 'Passenger Payment Received',
        body: `Payment of ₹${updated.amount.toLocaleString('en-IN')} received for ${routeLabel}.`,
        metadata: {
          rideId: updated.rideId,
          bookingId: updated.bookingId,
          routeLabel,
          actionUrl: `/rides/${updated.rideId}/host`,
        },
      }),
    ]).catch(() => undefined);

    return updated;
  }
}
