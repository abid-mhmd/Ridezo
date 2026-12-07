import { apiRequest } from '../../../api/http';
import type { ApiResponse } from '../../../common/types/api-response.types';
import type {
  ActiveTripSnapshot,
  ActiveTripRide,
} from '../types/active-trip-types';

export async function getActiveTrip(
  rideId: string,
): Promise<ActiveTripSnapshot> {
  const response = await apiRequest<ApiResponse<ActiveTripSnapshot>>(
    `/rides/${rideId}/active`,
  );
  return response.data;
}

export async function startRideTrip(rideId: string): Promise<ActiveTripRide> {
  const response = await apiRequest<ApiResponse<ActiveTripRide>>(
    `/rides/${rideId}/start`,
    { method: 'PATCH' },
  );
  return response.data;
}

export async function completeRideTrip(
  rideId: string,
): Promise<ActiveTripRide> {
  const response = await apiRequest<ApiResponse<ActiveTripRide>>(
    `/rides/${rideId}/complete`,
    { method: 'PATCH' },
  );
  return response.data;
}
