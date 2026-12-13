import type { CreatePaymentOrderResult } from '../../application/interfaces/create-payment-order.use-case.interface';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import type {
  CreatePaymentOrderResponseDto,
  PaymentResponseDto,
} from '../dto/payment-response.dto';

export class PaymentMapper {
  static toResponse(payment: PaymentEntity): PaymentResponseDto {
    return {
      id: payment.id,
      bookingId: payment.bookingId,
      rideId: payment.rideId,
      passengerId: payment.passengerId,
      driverId: payment.driverId,
      amount: payment.amount,
      currency: payment.currency,
      provider: payment.provider,
      gatewayOrderId: payment.gatewayOrderId,
      gatewayPaymentId: payment.gatewayPaymentId,
      receipt: payment.receipt,
      status: payment.status,
      failureReason: payment.failureReason,
      paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
      routeSnapshot: {
        originName: payment.routeSnapshot.originName,
        destinationName: payment.routeSnapshot.destinationName,
        departureTime: payment.routeSnapshot.departureTime.toISOString(),
        seatsBooked: payment.routeSnapshot.seatsBooked,
      },
      refund: {
        status: payment.refund.status,
        amount: payment.refund.amount,
        reason: payment.refund.reason,
        gatewayRefundId: payment.refund.gatewayRefundId,
        requestedBy: payment.refund.requestedBy,
        requestedAt: payment.refund.requestedAt
          ? payment.refund.requestedAt.toISOString()
          : null,
        processedBy: payment.refund.processedBy,
        processedAt: payment.refund.processedAt
          ? payment.refund.processedAt.toISOString()
          : null,
        adminNote: payment.refund.adminNote,
      },
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString(),
    };
  }

  static toResponseList(payments: PaymentEntity[]): PaymentResponseDto[] {
    return payments.map((payment) => this.toResponse(payment));
  }

  static toOrderResponse(
    result: CreatePaymentOrderResult,
  ): CreatePaymentOrderResponseDto {
    return {
      payment: this.toResponse(result.payment),
      checkout: {
        orderId: result.orderId,
        amountInSubunits: result.amountInSubunits,
        currency: result.currency,
        keyId: result.keyId,
      },
    };
  }
}
