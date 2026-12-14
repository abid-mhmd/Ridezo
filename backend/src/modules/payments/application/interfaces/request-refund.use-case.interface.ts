import type { PaymentEntity } from '../../domain/entities/payment.entity';
import type { RequestRefundDto } from '../dto/request-refund.dto';

export const REQUEST_REFUND_USE_CASE = Symbol('REQUEST_REFUND_USE_CASE');

export interface IRequestRefundUseCase {
  execute(
    paymentId: string,
    passengerId: string,
    dto: RequestRefundDto,
  ): Promise<PaymentEntity>;
}
