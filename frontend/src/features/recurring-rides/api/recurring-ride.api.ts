import { apiRequest } from '../../../api/http';
import { API_ENDPOINTS } from '../../../common/constants/api_endpoints';
import type { ApiResponse } from '../../../common/types/api-response.types';
import type {
  CreateRecurringRidePayload,
  CreateRecurringSubscriptionPayload,
  RecurringPaginationMeta,
  RecurringRide,
  RecurringRideDetails,
  RecurringRideStatus,
  RecurringSubscription,
} from '../types/recurring-ride.types';

interface PaginatedRecurringResponse {
  success: boolean;
  message: string;
  data: RecurringRide[];
  meta?: RecurringPaginationMeta;
  pagination?: RecurringPaginationMeta;
}

export async function createRecurringRide(
  payload: CreateRecurringRidePayload,
): Promise<{ schedule: RecurringRide; generatedCount: number }> {
  const response = await apiRequest<
    ApiResponse<{ schedule: RecurringRide; generatedCount: number }>
  >(API_ENDPOINTS.RECURRING_RIDES.ROOT, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function getMyRecurringRides(params: {
  page?: number;
  limit?: number;
  status?: RecurringRideStatus | '';
  search?: string;
}): Promise<{
  schedules: RecurringRide[];
  pagination: RecurringPaginationMeta;
}> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
  });
  if (params.status) query.set('status', params.status);
  if (params.search?.trim()) query.set('search', params.search.trim());

  const response = await apiRequest<PaginatedRecurringResponse>(
    `${API_ENDPOINTS.RECURRING_RIDES.MY_TEMPLATES}?${query.toString()}`,
  );

  const meta = response.meta ??
    response.pagination ?? {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      total: response.data.length,
      totalPages: 1,
    };

  return { schedules: response.data, pagination: meta };
}

export async function getRecurringRideDetails(
  id: string,
): Promise<RecurringRideDetails> {
  const response = await apiRequest<ApiResponse<RecurringRideDetails>>(
    API_ENDPOINTS.RECURRING_RIDES.BY_ID(id),
  );
  return response.data;
}

export async function updateRecurringRideStatus(
  id: string,
  payload: { status: RecurringRideStatus; cancelFutureRides?: boolean },
): Promise<RecurringRide> {
  const response = await apiRequest<ApiResponse<RecurringRide>>(
    API_ENDPOINTS.RECURRING_RIDES.STATUS(id),
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function requestRecurringSubscription(
  scheduleId: string,
  payload: CreateRecurringSubscriptionPayload,
): Promise<RecurringSubscription> {
  const response = await apiRequest<ApiResponse<RecurringSubscription>>(
    API_ENDPOINTS.RECURRING_RIDES.SUBSCRIPTIONS(scheduleId),
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function getMyRecurringSubscriptions(): Promise<
  RecurringSubscription[]
> {
  const response = await apiRequest<ApiResponse<RecurringSubscription[]>>(
    API_ENDPOINTS.RECURRING_RIDES.MY_SUBSCRIPTIONS,
  );
  return response.data;
}

export async function respondToRecurringSubscription(
  subId: string,
  payload: { status: 'approved' | 'rejected'; rejectionReason?: string },
): Promise<RecurringSubscription> {
  const response = await apiRequest<ApiResponse<RecurringSubscription>>(
    API_ENDPOINTS.RECURRING_RIDES.RESPOND_SUBSCRIPTION(subId),
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function cancelRecurringSubscription(
  subId: string,
): Promise<RecurringSubscription> {
  const response = await apiRequest<ApiResponse<RecurringSubscription>>(
    API_ENDPOINTS.RECURRING_RIDES.CANCEL_SUBSCRIPTION(subId),
    {
      method: 'PATCH',
    },
  );
  return response.data;
}

export async function updateRecurringRide(
  id: string,
  payload: Partial<
    Pick<
      CreateRecurringRidePayload,
      | 'origin'
      | 'destination'
      | 'stops'
      | 'daysOfWeek'
      | 'departureTime'
      | 'startDate'
      | 'endDate'
      | 'pricePerSeat'
      | 'preferences'
      | 'pickupInstructions'
    >
  >,
): Promise<RecurringRide> {
  const response = await apiRequest<ApiResponse<RecurringRide>>(
    API_ENDPOINTS.RECURRING_RIDES.BY_ID(id),
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}
