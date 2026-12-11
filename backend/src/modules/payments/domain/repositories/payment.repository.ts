import type {
  PaymentEntity,
  PaymentRouteSnapshot,
} from '../entities/payment.entity';
import type {
  PaymentGatewayProvider,
  PaymentStatus,
  RefundStatus,
} from '../enums/peymens.enums';

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface CreatePaymentData {
  bookingId: string;
  rideId: string;
  passengerId: string;
  driverId: string;
  amount: number;
  currency: string;
  provider: PaymentGatewayProvider;
  gatewayOrderId: string;
  receipt: string;
  routeSnapshot: PaymentRouteSnapshot;
}

export interface ListUserPaymentsQuery {
  page: number;
  limit: number;
  status?: PaymentStatus;
  role?: 'passenger' | 'driver' | 'all';
}

export interface ListAdminPaymentsQuery {
  page: number;
  limit: number;
  status?: PaymentStatus;
  refundStatus?: RefundStatus;
  search?: string;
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

export interface IPaymentRepository {
  create(data: CreatePaymentData): Promise<PaymentEntity>;
  findById(paymentId: string): Promise<PaymentEntity | null>;
  findByOrderId(gatewayOrderId: string): Promise<PaymentEntity | null>;
  findLatestByBookingId(bookingId: string): Promise<PaymentEntity | null>;
  findPaidByBookingId(bookingId: string): Promise<PaymentEntity | null>;
  markAsPaid(
    paymentId: string,
    gatewayPaymentId: string,
    paidAt: Date,
  ): Promise<PaymentEntity | null>;
  markAsFailed(
    paymentId: string,
    reason: string,
  ): Promise<PaymentEntity | null>;
  requestRefund(
    paymentId: string,
    data: {
      amount: number;
      reason: string;
      requestedBy: string;
      requestedAt: Date;
    },
  ): Promise<PaymentEntity | null>;
  updateRefundResult(
    paymentId: string,
    data: {
      refundStatus: RefundStatus;
      amount?: number;
      gatewayRefundId?: string | null;
      processedBy: string;
      processedAt: Date;
      adminNote: string | null;
      markPaymentRefunded?: boolean;
    },
  ): Promise<PaymentEntity | null>;
  findByUserId(
    userId: string,
    query: ListUserPaymentsQuery,
  ): Promise<{ payments: PaymentEntity[]; total: number }>;
  findAll(
    query: ListAdminPaymentsQuery,
  ): Promise<{ payments: PaymentEntity[]; total: number }>;
  getAdminSummary(): Promise<AdminPaymentSummary>;
}
