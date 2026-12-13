import type { PaymentEntity } from '../../domain/entities/payment.entity';

export const GET_BOOKING_PAYMENT_USE_CASE = Symbol(
  'GET_BOOKING_PAYMENT_USE_CASE',
);

export interface IGetBookingPaymentUseCase {
  execute(bookingId: string, userId: string): Promise<PaymentEntity | null>;
}
