import type { RideEntity } from '../entities/ride.entity';
import type { RideStatus } from '../enums/ride.enums';
import type { RideLiveLocation } from '../entities/ride.entity';

export const RIDE_REPOSITORY = Symbol('RIDE_REPOSITORY');

export type CreateRideData = Omit<RideEntity, 'id' | 'createdAt' | 'updatedAt'>;

export type UpdateRideData = Partial<
  Pick<
    RideEntity,
    | 'origin'
    | 'destination'
    | 'stops'
    | 'departureTime'
    | 'estimatedArrivalTime'
    | 'pricePerSeat'
    | 'preferences'
    | 'pickupInstructions'
  >
>;

export interface ListRidesQuery {
  page: number;
  limit: number;
  timeFilter?: 'all' | 'upcoming' | 'past';
  search?: string;
}

export interface AdminListRidesQuery {
  page: number;
  limit: number;
  search?: string;
  status?: RideStatus;
}

export interface SearchRidesQuery {
  originLongitude: number;
  originLatitude: number;
  destinationLongitude: number;
  destinationLatitude: number;
  departureDate: Date;
  seats: number;
  minPrice?: number;
  maxPrice?: number;
  page: number;
  limit: number;
}
export interface SearchRidesQuery {
  originLongitude: number;
  originLatitude: number;
  destinationLongitude: number;
  destinationLatitude: number;
  departureDate: Date;
  seats: number;
  minPrice?: number;
  maxPrice?: number;
  departureWindows?: ('morning' | 'afternoon' | 'evening')[];
  sortBy?: 'departure' | 'price-low' | 'price-high';
  page: number;
  limit: number;
}

export interface IRideRepository {
  create(data: CreateRideData): Promise<RideEntity>;
  findById(rideId: string): Promise<RideEntity | null>;
  findByDriverId(
    driverId: string,
    query: ListRidesQuery,
  ): Promise<{
    rides: RideEntity[];
    total: number;
  }>;
  findAll(
    query: AdminListRidesQuery,
  ): Promise<{ rides: RideEntity[]; total: number }>;
  update(
    rideId: string,
    driverId: string,
    data: UpdateRideData,
  ): Promise<RideEntity | null>;
  cancel(rideId: string, driverId: string): Promise<boolean>;
  cancelByAdmin(rideId: string): Promise<boolean>;
  search(
    query: SearchRidesQuery,
    excludeDriverId?: string,
  ): Promise<{
    rides: RideEntity[];
    total: number;
  }>;
  reserveSeats(rideId: string, seats: number): Promise<boolean>;
  releaseSeats(rideId: string, seats: number): Promise<void>;
  findUpcomingByRecurringRideId(
    recurringRideId: string,
    fromDate?: Date,
  ): Promise<RideEntity[]>;
  cancelFutureByRecurringRideId(
    recurringRideId: string,
    fromDate?: Date,
  ): Promise<number>;
  updateFutureByRecurringRideId(
    recurringRideId: string,
    data: Pick<
      UpdateRideData,
      'pricePerSeat' | 'preferences' | 'pickupInstructions'
    >,
    fromDate?: Date,
  ): Promise<number>;

  startRide(
    rideId: string,
    driverId: string,
    startedAt: Date,
  ): Promise<RideEntity | null>;
  completeRide(
    rideId: string,
    driverId: string,
    completedAt: Date,
  ): Promise<RideEntity | null>;
  updateLastKnownLocation(
    rideId: string,
    location: RideLiveLocation,
  ): Promise<void>;
}
