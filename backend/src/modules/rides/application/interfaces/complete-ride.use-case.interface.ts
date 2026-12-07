import type { RideEntity } from '../../domain/entities/ride.entity';

export const COMPLETE_RIDE_USE_CASE = Symbol('COMPLETE_RIDE_USE_CASE');

export interface ICompleteRideUseCase {
  execute(driverId: string, rideId: string): Promise<RideEntity>;
}
