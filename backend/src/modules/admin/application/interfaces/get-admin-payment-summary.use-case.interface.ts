import type { AdminPaymentSummary } from '../../../payments/domain/repositories/payment.repository';

export const GET_ADMIN_PAYMENT_SUMMARY_USE_CASE = Symbol(
  'GET_ADMIN_PAYMENT_SUMMARY_USE_CASE',
);

export interface IGetAdminPaymentSummaryUseCase {
  execute(): Promise<AdminPaymentSummary>;
}
