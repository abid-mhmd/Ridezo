import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { RIDE_REPOSITORY } from './domain/repositories/ride.repository';
import { MongooseRideRepository } from './infrastructure/persistence/mongoose/mongoose-ride.repository';
import {
  Ride,
  RideSchema,
} from './infrastructure/persistence/mongoose/ride.schema';
import { UsersModule } from '../users/users.module';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { BookingsModule } from '../bookings/bookings.module';
import { CreateRideUseCase } from './application/use-cases/create-ride.use-case';
import { GetMyRidesUseCase } from './application/use-cases/get-my-rides.use-case';
import { GetRideDetailsUseCase } from './application/use-cases/get-ride-details.use-case';
import { UpdateRideUseCase } from './application/use-cases/update-ride.use-case';
import { CancelRideUseCase } from './application/use-cases/cancel-ride.use-case';
import { CREATE_RIDE_USE_CASE } from './application/interfaces/create-ride.use-case.interface';
import { GET_MY_RIDES_USE_CASE } from './application/interfaces/get-my-rides.use-case.interface';
import { GET_RIDE_DETAILS_USE_CASE } from './application/interfaces/get-ride-details.use-case';
import { UPDATE_RIDE_USE_CASE } from './application/interfaces/update-ride.use-case.interface';
import { CANCEL_RIDE_USE_CASE } from './application/interfaces/cancel-ride.use-case';
import { RidesController } from './presentation/rides.controller';
import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { SearchRidesUseCase } from './application/use-cases/search-rides.use-case';
import { SEARCH_RIDES_USE_CASE } from './application/interfaces/search-rides.use-case.interface';
import { NotificationsModule } from '../notifications/notifications.module';
import { START_RIDE_USE_CASE } from './application/interfaces/start-ride.use-case.interface';
import { StartRideUseCase } from './application/use-cases/start-ride.use-case';
import { COMPLETE_RIDE_USE_CASE } from './application/interfaces/complete-ride.use-case.interface';
import { CompleteRideUseCase } from './application/use-cases/complete-ride.use-case';
import { GET_ACTIVE_TRIP_USE_CASE } from './application/interfaces/get-active-trip.use-case.interface';
import { GetActiveTripUseCase } from './application/use-cases/get-active-trip.use-case';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Ride.name,
        schema: RideSchema,
      },
    ]),
    UsersModule,
    SecurityModule,
    VehiclesModule,
    forwardRef(() => BookingsModule),
    NotificationsModule,
  ],
  controllers: [RidesController],
  providers: [
    {
      provide: RIDE_REPOSITORY,
      useClass: MongooseRideRepository,
    },
    {
      provide: CREATE_RIDE_USE_CASE,
      useClass: CreateRideUseCase,
    },
    {
      provide: GET_MY_RIDES_USE_CASE,
      useClass: GetMyRidesUseCase,
    },
    {
      provide: GET_RIDE_DETAILS_USE_CASE,
      useClass: GetRideDetailsUseCase,
    },
    {
      provide: UPDATE_RIDE_USE_CASE,
      useClass: UpdateRideUseCase,
    },
    {
      provide: CANCEL_RIDE_USE_CASE,
      useClass: CancelRideUseCase,
    },
    {
      provide: SEARCH_RIDES_USE_CASE,
      useClass: SearchRidesUseCase,
    },
    {
      provide: START_RIDE_USE_CASE,
      useClass: StartRideUseCase,
    },
    {
      provide: COMPLETE_RIDE_USE_CASE,
      useClass: CompleteRideUseCase,
    },
    {
      provide: GET_ACTIVE_TRIP_USE_CASE,
      useClass: GetActiveTripUseCase,
    },
  ],
  exports: [RIDE_REPOSITORY],
})
export class RidesModule {}
