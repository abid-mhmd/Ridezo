import { PaymentMapper } from '../../../payments/presentation/mappers/payment.mapper';
import type { AdminPaymentItem } from '../../application/interfaces/list-admin-payments.use-case.interface';
import type { AdminPaymentResponseDto } from '../dto/admin-payment-response.dto';

export class AdminPaymentMapper {
  static toResponse(item: AdminPaymentItem): AdminPaymentResponseDto {
    const {
      payment,
      passenger,
      driver,
      refundRequestedByUser,
      refundProcessedByUser,
    } = item;

    return {
      ...PaymentMapper.toResponse(payment),
      passenger,
      driver,
      refundRequestedByUser,
      refundProcessedByUser,
    };
  }

  static toResponseList(items: AdminPaymentItem[]): AdminPaymentResponseDto[] {
    return items.map((item) => this.toResponse(item));
  }
}
