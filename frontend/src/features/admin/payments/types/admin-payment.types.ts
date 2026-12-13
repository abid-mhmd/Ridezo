import type {
  Payment,
  PaymentStatus,
  RefundStatus,
} from '../../../payments/types/payment.types';

export interface AdminPaymentUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface AdminPayment extends Payment {
  passenger: AdminPaymentUser | null;
  driver: AdminPaymentUser | null;
  refundRequestedByUser: AdminPaymentUser | null;
  refundProcessedByUser: AdminPaymentUser | null;
}

export interface AdminPaymentSummary {
  totalTransactions: number;
  paidCount: number;
  pendingCount: number;
  failedCount: number;
  refundedCount: number;
  pendingRefundRequests: number;
  grossRevenue: number;
  totalRefundedAmount: number;
  netRevenue: number;
}

export interface AdminPaymentsQueryParams {
  page?: number;
  limit?: number;
  status?: PaymentStatus | '';
  refundStatus?: RefundStatus | '';
  search?: string;
}

export interface AdminPaymentsListResult {
  payments: AdminPayment[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProcessAdminRefundPayload {
  decision: 'approve' | 'reject';
  adminNote?: string;
}
