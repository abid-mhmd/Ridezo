import type { AdminPaymentItem } from './list-admin-payments.use-case.interface';

export const GET_ADMIN_PAYMENT_DETAILS_USE_CASE = Symbol(
  'GET_ADMIN_PAYMENT_DETAILS_USE_CASE',
);

export interface IGetAdminPaymentDetailsUseCase {
  execute(paymentId: string): Promise<AdminPaymentItem>;
}
