import { API_ENDPOINTS } from '../../../../common/constants/api_endpoints';
import type { ApiResponse } from '../../../../common/types/api-response.types';
import type {
  RecurringRide,
  RecurringRideDetails,
  RecurringRideStatus,
} from '../../../recurring-rides/types/recurring-ride.types';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export interface AdminRecurringRideListResponse {
  schedules: RecurringRide[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface RunGenerationResult {
  schedulesProcessed: number;
  ridesCreated: number;
  autoBookingsCreated: number;
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    return Array.isArray(message) ? message.join(', ') : String(message);
  }
  return fallback;
}

export async function getAdminRecurringRides(
  accessToken: string,
  params: {
    page: number;
    limit: number;
    search?: string;
    status?: RecurringRideStatus | '';
  },
): Promise<AdminRecurringRideListResponse> {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });

  if (params.search?.trim()) {
    searchParams.set('search', params.search.trim());
  }

  if (params.status) {
    searchParams.set('status', params.status);
  }

  const response = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.ADMIN.RECURRING_RIDES}?${searchParams.toString()}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    },
  );

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok || !payload) {
    throw new Error(
      extractErrorMessage(
        payload,
        'Unable to load recurring rides. Please try again.',
      ),
    );
  }

  const res = payload as Record<string, unknown>;
  const data = res.data as
    RecurringRide[] | Record<string, unknown> | undefined;

  const schedules: RecurringRide[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.schedules)
      ? (data.schedules as RecurringRide[])
      : [];

  const meta = ((!Array.isArray(data)
    ? (data?.pagination ?? data?.meta)
    : undefined) ??
    res.meta ??
    res.pagination ??
    {}) as Record<string, unknown>;

  const total = Number(meta.total) || schedules.length;
  const limit = Number(meta.limit) || params.limit;

  return {
    schedules,
    pagination: {
      page: Number(meta.page) || params.page,
      limit,
      total,
      totalPages:
        Number(meta.totalPages) || Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminRecurringRideDetails(
  accessToken: string,
  scheduleId: string,
): Promise<RecurringRideDetails> {
  const response = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.ADMIN.RECURRING_RIDE_BY_ID(scheduleId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        'Unable to load schedule details. Please try again.',
      ),
    );
  }

  return (data as ApiResponse<RecurringRideDetails>).data;
}

export async function updateAdminRecurringRideStatus(
  accessToken: string,
  scheduleId: string,
  body: { status: RecurringRideStatus; cancelFutureRides?: boolean },
): Promise<RecurringRide> {
  const response = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.ADMIN.UPDATE_RECURRING_RIDE_STATUS(scheduleId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      credentials: 'include',
      body: JSON.stringify(body),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        'Unable to update schedule status. Please try again.',
      ),
    );
  }

  return (data as ApiResponse<RecurringRide>).data;
}

export async function runAdminRecurringGeneration(
  accessToken: string,
): Promise<RunGenerationResult> {
  const response = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.ADMIN.RUN_RECURRING_GENERATION}`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        'Unable to trigger ride generation. Please try again.',
      ),
    );
  }

  return (data as ApiResponse<RunGenerationResult>).data;
}
