import {
  BadRequestException,
  ConflictException,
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
import {
  PAYMENT_GATEWAY,
  type IPaymentGateway,
} from '../../../payments/application/ports/payment-gateway.port';
import {
  PaymentStatus,
  RefundStatus,
} from '../../../payments/domain/enums/peymens.enums';
import {
  PAYMENT_REPOSITORY,
  type IPaymentRepository,
} from '../../../payments/domain/repositories/payment.repository';
import type { ProcessAdminRefundDto } from '../dto/process-admin-refund.dto';
import {
  GET_ADMIN_PAYMENT_DETAILS_USE_CASE,
  type IGetAdminPaymentDetailsUseCase,
} from '../interfaces/get-admin-payment-details.use-case.interface';
import type { AdminPaymentItem } from '../interfaces/list-admin-payments.use-case.interface';
import type { IProcessAdminRefundUseCase } from '../interfaces/process-admin-refund.use-case.interface';

@Injectable()
export class ProcessAdminRefundUseCase implements IProcessAdminRefundUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly _paymentRepository: IPaymentRepository,
    @Inject(PAYMENT_GATEWAY)
    private readonly _paymentGateway: IPaymentGateway,
    @Inject(GET_ADMIN_PAYMENT_DETAILS_USE_CASE)
    private readonly _getPaymentDetailsUseCase: IGetAdminPaymentDetailsUseCase,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    adminId: string,
    paymentId: string,
    dto: ProcessAdminRefundDto,
  ): Promise<AdminPaymentItem> {
    const payment = await this._paymentRepository.findById(paymentId);

    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }

    if (payment.status !== PaymentStatus.PAID) {
      throw new BadRequestException(
        'Refund actions are only allowed for paid transactions.',
      );
    }

    const adminNote = dto.adminNote?.trim() || null;
    const routeLabel = `${payment.routeSnapshot.originName.split(',')[0]} → ${payment.routeSnapshot.destinationName.split(',')[0]}`;

    if (dto.decision === 'reject') {
      if (payment.refund.status !== RefundStatus.REQUESTED) {
        throw new BadRequestException(
          'Only pending refund requests can be rejected.',
        );
      }

      if (!adminNote) {
        throw new BadRequestException(
          'An admin note is required when rejecting a refund request.',
        );
      }

      const rejected = await this._paymentRepository.updateRefundResult(
        payment.id,
        {
          refundStatus: RefundStatus.REJECTED,
          processedBy: adminId,
          processedAt: new Date(),
          adminNote,
          markPaymentRefunded: false,
        },
      );

      if (!rejected) {
        throw new ConflictException(
          'Payment refund state changed concurrently. Please refresh.',
        );
      }

      void this._createNotificationUseCase
        .execute({
          recipientId: payment.passengerId,
          actorId: adminId,
          category: NotificationCategory.PAYMENT,
          type: NotificationType.PAYMENT_UPDATE,
          title: 'Refund Request Declined',
          body: `Your refund request for ${routeLabel} was declined. Reason: ${adminNote}`,
          metadata: {
            rideId: payment.rideId,
            bookingId: payment.bookingId,
            routeLabel,
            actionUrl: `/bookings/${payment.bookingId}`,
          },
        })
        .catch(() => undefined);

      return this._getPaymentDetailsUseCase.execute(payment.id);
    }

    // Approve & execute refund via Razorpay
    if (payment.refund.status === RefundStatus.PROCESSED) {
      throw new ConflictException(
        'Refund has already been processed for this payment.',
      );
    }

    if (!payment.gatewayPaymentId) {
      throw new BadRequestException(
        'Gateway payment ID is missing; cannot execute refund.',
      );
    }

    const refundAmount =
      payment.refund.amount > 0 ? payment.refund.amount : payment.amount;
    const amountInSubunits = Math.round(refundAmount * 100);

    let gatewayRefundId: string;
    try {
      const gatewayResult = await this._paymentGateway.refundPayment({
        paymentId: payment.gatewayPaymentId,
        amountInSubunits,
        notes: {
          paymentId: payment.id,
          bookingId: payment.bookingId,
          processedBy: adminId,
        },
      });
      gatewayRefundId = gatewayResult.refundId;
    } catch (error) {
      await this._paymentRepository.updateRefundResult(payment.id, {
        refundStatus: RefundStatus.FAILED,
        amount: refundAmount,
        processedBy: adminId,
        processedAt: new Date(),
        adminNote:
          adminNote ?? 'Gateway refund call failed. Retry from admin portal.',
        markPaymentRefunded: false,
      });
      throw error;
    }

    const updated = await this._paymentRepository.updateRefundResult(
      payment.id,
      {
        refundStatus: RefundStatus.PROCESSED,
        amount: refundAmount,
        gatewayRefundId,
        processedBy: adminId,
        processedAt: new Date(),
        adminNote,
        markPaymentRefunded: true,
      },
    );

    if (!updated) {
      throw new ConflictException(
        'Refund succeeded at gateway, but payment state changed concurrently.',
      );
    }

    void Promise.all([
      this._createNotificationUseCase.execute({
        recipientId: payment.passengerId,
        actorId: adminId,
        category: NotificationCategory.PAYMENT,
        type: NotificationType.PAYMENT_UPDATE,
        title: 'Refund Processed',
        body: `Your refund of ₹${refundAmount.toLocaleString('en-IN')} for ${routeLabel} has been processed (Ref: ${gatewayRefundId}).`,
        metadata: {
          rideId: payment.rideId,
          bookingId: payment.bookingId,
          routeLabel,
          actionUrl: `/bookings/${payment.bookingId}`,
        },
      }),
      this._createNotificationUseCase.execute({
        recipientId: payment.driverId,
        actorId: adminId,
        category: NotificationCategory.PAYMENT,
        type: NotificationType.PAYMENT_UPDATE,
        title: 'Passenger Payment Refunded',
        body: `A refund of ₹${refundAmount.toLocaleString('en-IN')} was issued for booking on ${routeLabel}.`,
        metadata: {
          rideId: payment.rideId,
          bookingId: payment.bookingId,
          routeLabel,
          actionUrl: `/bookings/${payment.bookingId}?role=driver`,
        },
      }),
    ]).catch(() => undefined);

    return this._getPaymentDetailsUseCase.execute(payment.id);
  }
}
