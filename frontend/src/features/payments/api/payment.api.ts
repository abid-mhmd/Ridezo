import { apiRequest } from '../../../api/http';
import { API_ENDPOINTS } from '../../../common/constants/api_endpoints';
import type { ApiResponse } from '../../../common/types/api-response.types';
import type {
  CreatePaymentOrderResponse,
  MyPaymentsQuery,
  Payment,
  RequestRefundPayload,
  VerifyPaymentPayload,
} from '../types/payment.types';

export interface PaymentPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedPaymentsResult {
  payments: Payment[];
  meta: PaymentPaginationMeta;
}

type PaginatedPaymentsApiResponse = ApiResponse<Payment[]> & {
  meta?: PaymentPaginationMeta;
};

export async function createPaymentOrder(
  bookingId: string,
): Promise<CreatePaymentOrderResponse> {
  const response = await apiRequest<ApiResponse<CreatePaymentOrderResponse>>(
    API_ENDPOINTS.PAYMENTS.CREATE_ORDER,
    {
      method: 'POST',
      body: JSON.stringify({ bookingId }),
    },
  );

  return response.data;
}

export async function verifyPayment(
  payload: VerifyPaymentPayload,
): Promise<Payment> {
  const response = await apiRequest<ApiResponse<Payment>>(
    API_ENDPOINTS.PAYMENTS.VERIFY,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

  return response.data;
}

export async function getBookingPayment(
  bookingId: string,
): Promise<Payment | null> {
  const response = await apiRequest<ApiResponse<Payment | null>>(
    API_ENDPOINTS.PAYMENTS.BY_BOOKING(bookingId),
  );

  return response.data ?? null;
}

export async function getMyPayments(
  query: MyPaymentsQuery = {},
): Promise<PaginatedPaymentsResult> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (query.status) {
    params.set('status', query.status);
  }

  if (query.role && query.role !== 'all') {
    params.set('role', query.role);
  }

  const response = await apiRequest<PaginatedPaymentsApiResponse>(
    `${API_ENDPOINTS.PAYMENTS.MY_PAYMENTS}?${params.toString()}`,
  );

  const payments = Array.isArray(response.data) ? response.data : [];

  return {
    payments,
    meta: response.meta ?? {
      page,
      limit,
      total: payments.length,
      totalPages: 1,
    },
  };
}

export async function requestPaymentRefund(
  paymentId: string,
  payload: RequestRefundPayload,
): Promise<Payment> {
  const response = await apiRequest<ApiResponse<Payment>>(
    API_ENDPOINTS.PAYMENTS.REQUEST_REFUND(paymentId),
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

  return response.data;
}
