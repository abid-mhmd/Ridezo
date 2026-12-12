import type { PaymentEntity } from '../../domain/entities/payment.entity';
import type { CreatePaymentOrderDto } from '../dto/create-payment-order.dto';

export const CREATE_PAYMENT_ORDER_USE_CASE = Symbol(
  'CREATE_PAYMENT_ORDER_USE_CASE',
);

export interface CreatePaymentOrderResult {
  payment: PaymentEntity;
  orderId: string;
  amountInSubunits: number;
  currency: string;
  keyId: string;
}

export interface ICreatePaymentOrderUseCase {
  execute(
    passengerId: string,
    dto: CreatePaymentOrderDto,
  ): Promise<CreatePaymentOrderResult>;
}
