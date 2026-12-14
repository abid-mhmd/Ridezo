import type { ProcessAdminRefundDto } from '../dto/process-admin-refund.dto';
import type { AdminPaymentItem } from './list-admin-payments.use-case.interface';

export const PROCESS_ADMIN_REFUND_USE_CASE = Symbol(
  'PROCESS_ADMIN_REFUND_USE_CASE',
);

export interface IProcessAdminRefundUseCase {
  execute(
    adminId: string,
    paymentId: string,
    dto: ProcessAdminRefundDto,
  ): Promise<AdminPaymentItem>;
}
