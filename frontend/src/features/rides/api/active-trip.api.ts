import { apiRequest } from '../../../api/http';
import type { ApiResponse } from '../../../common/types/api-response.types';
import type {
  ActiveTripRide,
  ActiveTripSnapshot,
} from '../types/active-trip-types';
import type { RideLocation } from '../types/ride.types';
import { toLatLng, type LatLngTuple } from '../utils/trip-telemetry.utils';

const OSRM_ROUTE_BASE_URL = 'https://router.project-osrm.org/route/v1/driving';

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

// Fetches a road-following driving route from the public OSRM API.
export async function fetchRoadPolyline(
  waypoints: RideLocation[],
  signal?: AbortSignal,
): Promise<LatLngTuple[]> {
  const fallback = waypoints.map(toLatLng);
  if (waypoints.length < 2) return fallback;

  try {
    const coordString = waypoints
      .map(
        (w) =>
          `${w.coordinates.coordinates[0]},${w.coordinates.coordinates[1]}`,
      )
      .join(';');

    const res = await fetch(
      `${OSRM_ROUTE_BASE_URL}/${coordString}?overview=full&geometries=geojson`,
      { signal },
    );

    if (!res.ok) return fallback;

    const data = (await res.json()) as {
      routes?: { geometry?: { coordinates?: [number, number][] } }[];
    };

    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) return fallback;

    return coords.map(([lng, lat]) => [lat, lng] as LatLngTuple);
  } catch {
    return fallback;
  }
}
