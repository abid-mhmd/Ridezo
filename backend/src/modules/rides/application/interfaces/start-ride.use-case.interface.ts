import type { RideEntity } from '../../domain/entities/ride.entity';

export const START_RIDE_USE_CASE = Symbol('START_RIDE_USE_CASE');

export interface IStartRideUseCase {
  execute(driverId: string, rideId: string): Promise<RideEntity>;
}
