import { API_ENDPOINTS } from '../../../../common/constants/api_endpoints';
import type {
  AdminPayment,
  AdminPaymentsListResult,
  AdminPaymentsQueryParams,
  AdminPaymentSummary,
  ProcessAdminRefundPayload,
} from '../types/admin-payment.types';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  'http://localhost:3000/api';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

async function adminPaymentsRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as
    ApiEnvelope<T> | { message?: string | string[] } | null;

  if (!response.ok) {
    const rawMsg = payload?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || 'Admin payments request failed.';
    throw new Error(msg);
  }

  return payload as ApiEnvelope<T>;
}

export async function getAdminPayments(
  accessToken: string,
  params: AdminPaymentsQueryParams = {},
): Promise<AdminPaymentsListResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;

  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (params.status) query.set('status', params.status);
  if (params.refundStatus) query.set('refundStatus', params.refundStatus);
  if (params.search?.trim()) query.set('search', params.search.trim());

  const res = await adminPaymentsRequest<AdminPayment[]>(
    `${API_ENDPOINTS.ADMIN.PAYMENTS}?${query.toString()}`,
    accessToken,
  );

  const payments = Array.isArray(res.data) ? res.data : [];

  return {
    payments,
    meta: res.meta ?? {
      page,
      limit,
      total: payments.length,
      totalPages: 1,
    },
  };
}

export async function getAdminPaymentSummary(
  accessToken: string,
): Promise<AdminPaymentSummary> {
  const res = await adminPaymentsRequest<AdminPaymentSummary>(
    API_ENDPOINTS.ADMIN.PAYMENT_SUMMARY,
    accessToken,
  );

  return res.data;
}

export async function getAdminPaymentDetails(
  accessToken: string,
  paymentId: string,
): Promise<AdminPayment> {
  const res = await adminPaymentsRequest<AdminPayment>(
    API_ENDPOINTS.ADMIN.PAYMENT_BY_ID(paymentId),
    accessToken,
  );

  return res.data;
}

export async function processAdminPaymentRefund(
  accessToken: string,
  paymentId: string,
  payload: ProcessAdminRefundPayload,
): Promise<AdminPayment> {
  const res = await adminPaymentsRequest<AdminPayment>(
    API_ENDPOINTS.ADMIN.PROCESS_PAYMENT_REFUND(paymentId),
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );

  return res.data;
}
