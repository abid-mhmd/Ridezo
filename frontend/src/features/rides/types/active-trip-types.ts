import type { Ride, RideStatus } from './ride.types';

export interface LiveDriverLocation {
  rideId?: string;
  lat: number;
  lng: number;
  speedKmh: number | null;
  heading: number | null;
  accuracy: number | null;
  updatedAt: string;
}

export interface ActiveTripPassengerSummary {
  bookingId: string;
  passengerId: string;
  firstName: string;
  lastName: string;
  phone?: string;
  profilePhoto?: string;
  seatsRequested: number;
  totalPrice: number;
  status: string;
}

export interface ActiveTripBookingSummary {
  id: string;
  seatsRequested: number;
  totalPrice: number;
  status: string;
}

export interface ActiveTripRide extends Ride {
  startedAt?: string | null;
  completedAt?: string | null;
  lastKnownLocation?: LiveDriverLocation | null;
}

export interface ActiveTripSnapshot {
  ride: ActiveTripRide;
  viewerRole: 'driver' | 'passenger';
  liveLocation: LiveDriverLocation | null;
  myBooking: ActiveTripBookingSummary | null;
  passengers: ActiveTripPassengerSummary[];
}

export interface RideStatusUpdateEvent {
  rideId: string;
  status: RideStatus;
  startedAt?: string;
  completedAt?: string;
}
