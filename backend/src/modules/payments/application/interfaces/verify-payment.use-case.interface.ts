import type { PaymentEntity } from '../../domain/entities/payment.entity';
import type { VerifyPaymentDto } from '../dto/verify-payment.dto';

export const VERIFY_PAYMENT_USE_CASE = Symbol('VERIFY_PAYMENT_USE_CASE');

export interface IVerifyPaymentUseCase {
  execute(passengerId: string, dto: VerifyPaymentDto): Promise<PaymentEntity>;
}
