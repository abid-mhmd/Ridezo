import { apiRequest } from '../../../api/http';
import type { ApiResponse } from '../../../common/types/api-response.types';

import type {
  Booking,
  CreateBookingPayload,
  MyBookingsResult,
} from '../types/booking-types';

export interface MyBookingsFilterParams {
  timeFilter?: 'all' | 'upcoming' | 'past';
  search?: string;
}

const BOOKING_ENDPOINTS = {
  ROOT: '/bookings',
  MY_BOOKINGS: '/bookings/my-bookings',
  DRIVER_REQUESTS: '/bookings/requests',
  BY_ID: (bookingId: string) => `/bookings/${bookingId}`,
  CANCEL: (bookingId: string) => `/bookings/${bookingId}/cancel`,
  RESPOND: (bookingId: string) => `/bookings/${bookingId}/respond`,
} as const;

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<Booking> {
  const response = await apiRequest<ApiResponse<Booking>>(
    BOOKING_ENDPOINTS.ROOT,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

  return response.data;
}

export async function getMyBookings(
  page = 1,
  limit = 10,
  filters?: MyBookingsFilterParams,
): Promise<MyBookingsResult> {
  const queryParams = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (filters?.timeFilter && filters.timeFilter !== 'all') {
    queryParams.set('timeFilter', filters.timeFilter);
  }

  if (filters?.search?.trim()) {
    queryParams.set('search', filters.search.trim());
  }

  const response = await apiRequest<ApiResponse<MyBookingsResult>>(
    `${BOOKING_ENDPOINTS.MY_BOOKINGS}?${queryParams.toString()}`,
  );

  return response.data;
}

export async function getDriverBookingRequests(
  page = 1,
  limit = 10,
): Promise<MyBookingsResult> {
  const queryParams = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest<ApiResponse<MyBookingsResult>>(
    `${BOOKING_ENDPOINTS.DRIVER_REQUESTS}?${queryParams.toString()}`,
  );

  return response.data;
}

export async function getBookingById(bookingId: string): Promise<Booking> {
  const response = await apiRequest<ApiResponse<Booking>>(
    BOOKING_ENDPOINTS.BY_ID(bookingId),
  );

  return response.data;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const response = await apiRequest<ApiResponse<Booking>>(
    BOOKING_ENDPOINTS.CANCEL(bookingId),
    {
      method: 'PATCH',
    },
  );

  return response.data;
}

export async function respondToBookingRequest(
  bookingId: string,
  payload: { decision: 'accepted' | 'rejected'; rejectionReason?: string },
): Promise<Booking> {
  const response = await apiRequest<ApiResponse<Booking>>(
    BOOKING_ENDPOINTS.RESPOND(bookingId),
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );

  return response.data;
}
