import type { LiveDriverLocation } from '../types/active-trip-types';
import type { RideLocation } from '../types/ride.types';

export type LatLngTuple = [number, number];

const EARTH_RADIUS_KM = 6371;
const DEFAULT_AVG_SPEED_KMH = 42;

// Converts an angle from degrees (like 90°) into radians.
function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

// Calculates the curved-surface distance (in kilometers) between two GPS points.
export function calculateDistanceKm(a: LatLngTuple, b: LatLngTuple): number {
  const dLat = toRadians(b[0] - a[0]);
  const dLng = toRadians(b[1] - a[1]);
  const lat1 = toRadians(a[0]);
  const lat2 = toRadians(b[0]);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Computes the compass bearing (0–359°) to rotate the driver's arrow marker.
export function calculateBearingDeg(a: LatLngTuple, b: LatLngTuple): number {
  const lat1 = toRadians(a[0]);
  const lat2 = toRadians(b[0]);
  const dLng = toRadians(b[1] - a[1]);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  return (Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
}

// Converts a compass angle into a readable label like "Heading North-East".
export function formatCompassHeading(heading?: number | null): string {
  if (heading === null || heading === undefined || Number.isNaN(heading)) {
    return 'Tracking';
  }
  const directions = [
    'North',
    'North-East',
    'East',
    'South-East',
    'South',
    'South-West',
    'West',
    'North-West',
  ];
  const index = Math.round((heading % 360) / 45) % 8;
  return `Heading ${directions[index]}`;
}

// Swaps GeoJSON [lng, lat] order to Leaflet's [lat, lng] order.
export function toLatLng(location: RideLocation): LatLngTuple {
  const [lng, lat] = location.coordinates.coordinates;
  return [lat, lng];
}

// Combines origin, intermediate stops, and destination into one ordered list.
export function buildWaypoints(
  origin: RideLocation,
  stops: RideLocation[],
  destination: RideLocation,
): RideLocation[] {
  return [origin, ...(stops ?? []), destination];
}

export interface TripTelemetry {
  totalDistanceKm: number;
  remainingDistanceKm: number;
  progressPercent: number;
  etaMinutes: number;
  etaDate: Date;
  speedKmh: number | null;
}

// Calculates live trip progress and arrival estimates (ETA) for the UI.
export function computeTripTelemetry(
  origin: RideLocation,
  destination: RideLocation,
  liveLocation: LiveDriverLocation | null,
  status: string,
): TripTelemetry {
  const start = toLatLng(origin);
  const end = toLatLng(destination);
  const totalDistanceKm = Math.max(0.1, calculateDistanceKm(start, end));

  if (status === 'completed') {
    return {
      totalDistanceKm,
      remainingDistanceKm: 0,
      progressPercent: 100,
      etaMinutes: 0,
      etaDate: new Date(),
      speedKmh: 0,
    };
  }

  const current: LatLngTuple = liveLocation
    ? [liveLocation.lat, liveLocation.lng]
    : start;

  const remainingDistanceKm = calculateDistanceKm(current, end);
  const coveredRatio = Math.min(
    1,
    Math.max(0, 1 - remainingDistanceKm / totalDistanceKm),
  );
  const progressPercent = liveLocation ? Math.round(coveredRatio * 100) : 0;

  const effectiveSpeed =
    liveLocation?.speedKmh && liveLocation.speedKmh >= 8
      ? liveLocation.speedKmh
      : DEFAULT_AVG_SPEED_KMH;

  const etaMinutes = Math.max(
    1,
    Math.round((remainingDistanceKm / effectiveSpeed) * 60),
  );
  const etaDate = new Date(Date.now() + etaMinutes * 60_000);

  return {
    totalDistanceKm,
    remainingDistanceKm,
    progressPercent,
    etaMinutes,
    etaDate,
    speedKmh: liveLocation?.speedKmh ?? null,
  };
}

// Converts the driver's last GPS timestamp into a human-friendly label.
export function formatRelativeSeconds(isoDate?: string | null): string {
  if (!isoDate) return 'Waiting for GPS';
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000),
  );

  if (diffSec < 5) return 'Updated just now';
  if (diffSec < 60) return `Updated ${diffSec}s ago`;

  const mins = Math.floor(diffSec / 60);
  return `Updated ${mins}m ago`;
}
