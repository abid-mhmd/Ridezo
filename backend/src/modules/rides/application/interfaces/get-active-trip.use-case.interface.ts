import type {
  RideEntity,
  RideLiveLocation,
} from '../../domain/entities/ride.entity';

export const GET_ACTIVE_TRIP_USE_CASE = Symbol('GET_ACTIVE_TRIP_USE_CASE');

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

export interface ActiveTripSnapshot {
  ride: RideEntity;
  viewerRole: 'driver' | 'passenger';
  liveLocation: RideLiveLocation | null;
  myBooking: {
    id: string;
    seatsRequested: number;
    totalPrice: number;
    status: string;
  } | null;
  passengers: ActiveTripPassengerSummary[];
}

export interface IGetActiveTripUseCase {
  execute(userId: string, rideId: string): Promise<ActiveTripSnapshot>;
}
