import type { PaginationMeta } from '../../../../common/interfaces/api-responce.interface';
import type { PaymentEntity } from '../../../payments/domain/entities/payment.entity';
import type { AdminPaymentQueryDto } from '../dto/admin-payment-query.dto';

export const LIST_ADMIN_PAYMENTS_USE_CASE = Symbol(
  'LIST_ADMIN_PAYMENTS_USE_CASE',
);

export interface AdminPaymentUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface AdminPaymentItem {
  payment: PaymentEntity;
  passenger: AdminPaymentUserSummary | null;
  driver: AdminPaymentUserSummary | null;
  refundRequestedByUser: AdminPaymentUserSummary | null;
  refundProcessedByUser: AdminPaymentUserSummary | null;
}

export interface ListAdminPaymentsResult {
  items: AdminPaymentItem[];
  pagination: PaginationMeta;
}

export interface IListAdminPaymentsUseCase {
  execute(query: AdminPaymentQueryDto): Promise<ListAdminPaymentsResult>;
}
