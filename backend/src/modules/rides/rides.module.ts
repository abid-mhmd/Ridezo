import { forwardRef, Inject, Module, type OnModuleInit } from '@nestjs/common';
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
import {
  REALTIME_EVENTS,
  REALTIME_REDIS_KEYS,
} from '../../infrastructure/realtime/realtime.constants';
import { RealtimeGateway } from '../../infrastructure/realtime/realtime.gateway';
import {
  REALTIME_EMITTER,
  type IRealtimeEmitter,
  type RideLocationPayload,
} from '../../infrastructure/realtime/realtime.port';
import { RedisService } from '../../infrastructure/redis/redis.service';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../bookings/domain/repositories/booking.repository';
import { BookingStatus } from '../bookings/domain/enums/booking.enums';
import { RideStatus } from './domain/enums/ride.enums';
import type { IRideRepository } from './domain/repositories/ride.repository';
import { RedisModule } from '../../infrastructure/redis/redis.module';

const MONGO_LOCATION_SYNC_INTERVAL_MS = 15_000;
const REDIS_LOCATION_TTL_SECONDS = 60 * 60 * 2; // 2 hours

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
    RedisModule,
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
export class RidesModule implements OnModuleInit {
  private readonly _lastMongoSyncByRide = new Map<string, number>();

  constructor(
    private readonly _realtimeGateway: RealtimeGateway,
    @Inject(REALTIME_EMITTER)
    private readonly _realtimeEmitter: IRealtimeEmitter,
    private readonly _redisService: RedisService,
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
    @Inject(forwardRef(() => BOOKING_REPOSITORY))
    private readonly _bookingRepository: IBookingRepository,
  ) {}

  onModuleInit(): void {
    // 1. Authorize users joining room "ride:{rideId}"
    this._realtimeGateway.registerRoomAuthorizer(
      'ride',
      async (userId, rideId) => {
        const ride = await this._rideRepository.findById(rideId);
        if (!ride) return false;
        if (ride.driverId === userId) return true;

        const bookings = await this._bookingRepository.findByRideId(rideId);
        return bookings.some(
          (b) =>
            b.passengerId === userId &&
            (b.status === BookingStatus.ACCEPTED ||
              b.status === BookingStatus.COMPLETED),
        );
      },
    );

    // 2. Handle live GPS updates emitted by the active ride's driver
    this._realtimeGateway.registerRideLocationHandler(
      async (userId: string, payload: RideLocationPayload) => {
        const ride = await this._rideRepository.findById(payload.rideId);
        if (!ride || ride.driverId !== userId) {
          return {
            ok: false,
            error: 'Only the ride driver can share location.',
          };
        }

        if (ride.status !== RideStatus.STARTED) {
          return { ok: false, error: 'Ride is not currently active.' };
        }

        const now = new Date();
        const locationData = {
          rideId: payload.rideId,
          lat: payload.lat,
          lng: payload.lng,
          speedKmh:
            typeof payload.speedKmh === 'number' &&
            !Number.isNaN(payload.speedKmh)
              ? Math.max(0, Math.round(payload.speedKmh))
              : null,
          heading:
            typeof payload.heading === 'number' &&
            !Number.isNaN(payload.heading)
              ? Math.round(payload.heading)
              : null,
          accuracy:
            typeof payload.accuracy === 'number' &&
            !Number.isNaN(payload.accuracy)
              ? Math.round(payload.accuracy)
              : null,
          updatedAt: now.toISOString(),
        };

        // Cache latest GPS in Redis for instant page-refresh hydration
        await this._redisService
          .set(
            REALTIME_REDIS_KEYS.rideLocation(payload.rideId),
            JSON.stringify(locationData),
            REDIS_LOCATION_TTL_SECONDS,
          )
          .catch(() => undefined);

        // Broadcast immediately to all joined passengers & driver tabs
        this._realtimeEmitter.emitToRide(
          payload.rideId,
          REALTIME_EVENTS.RIDE_LOCATION_UPDATE,
          locationData,
        );

        // Throttle MongoDB snapshot writes to once every 15s per ride
        const lastSync = this._lastMongoSyncByRide.get(payload.rideId) ?? 0;
        if (now.getTime() - lastSync >= MONGO_LOCATION_SYNC_INTERVAL_MS) {
          this._lastMongoSyncByRide.set(payload.rideId, now.getTime());
          void this._rideRepository
            .updateLastKnownLocation(payload.rideId, {
              lat: locationData.lat,
              lng: locationData.lng,
              speedKmh: locationData.speedKmh,
              heading: locationData.heading,
              accuracy: locationData.accuracy,
              updatedAt: now,
            })
            .catch(() => undefined);
        }

        return { ok: true };
      },
    );
  }
}
