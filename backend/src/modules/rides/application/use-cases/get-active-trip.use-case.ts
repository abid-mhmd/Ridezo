import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { REALTIME_REDIS_KEYS } from '../../../../infrastructure/realtime/realtime.constants';
import { RedisService } from '../../../../infrastructure/redis/redis.service';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import { BookingStatus } from '../../../bookings/domain/enums/booking.enums';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import {
  PROFILE_PHOTO_STORAGE,
  type IProfilePhotoStorage,
} from '../../../users/application/ports/profile-photo-storage';
import type { RideLiveLocation } from '../../domain/entities/ride.entity';
import {
  GET_RIDE_DETAILS_USE_CASE,
  type IGetRideDetailsUseCase,
} from '../interfaces/get-ride-details.use-case';
import type {
  ActiveTripPassengerSummary,
  ActiveTripSnapshot,
  IGetActiveTripUseCase,
} from '../interfaces/get-active-trip.use-case.interface';

export class ActiveTripAccessDeniedError extends Error {
  constructor() {
    super('Only the ride driver or confirmed passengers can view this trip.');
    this.name = 'ActiveTripAccessDeniedError';
  }
}

@Injectable()
export class GetActiveTripUseCase implements IGetActiveTripUseCase {
  constructor(
    @Inject(GET_RIDE_DETAILS_USE_CASE)
    private readonly _getRideDetailsUseCase: IGetRideDetailsUseCase,
    @Inject(forwardRef(() => BOOKING_REPOSITORY))
    private readonly _bookingRepository: IBookingRepository,
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly _profilePhotoStorage: IProfilePhotoStorage,
    private readonly _redisService: RedisService,
  ) {}
  async execute(userId: string, rideId: string): Promise<ActiveTripSnapshot> {
    const ride = await this._getRideDetailsUseCase.execute(rideId);
    const allBookings = await this._bookingRepository.findByRideId(rideId);

    const confirmedBookings = allBookings.filter(
      (b) =>
        b.status === BookingStatus.ACCEPTED ||
        b.status === BookingStatus.COMPLETED,
    );
    const isDriver = ride.driverId === userId;
    const callerBooking = confirmedBookings.find(
      (b) => b.passengerId === userId,
    );
    if (!isDriver && !callerBooking) {
      throw new ActiveTripAccessDeniedError();
    }

    const liveLocation: RideLiveLocation | null =
      ride.lastKnownLocation ?? null;
    try {
      const cached = await this._redisService.get(
        REALTIME_REDIS_KEYS.rideLocation(rideId),
      );
      if (cached) {
        const parsed = JSON.parse(cached) as {
            lat: number;
            lng: number;
            speedKmh: number | null;
            heading?: number | null;
            accuracy?: number | null;
            updatedAt: string;
          },
          liveLocation = {
            lat: parsed.lat,
            lng: parsed.lng,
            speedKmh: parsed.speedKmh ?? null,
            heading: parsed.heading ?? null,
            accuracy: parsed.accuracy ?? null,
            updatedAt: new Date(parsed.updatedAt),
          };
      }
    } catch {}
    let passengers: ActiveTripPassengerSummary[] = [];
    if (isDriver && confirmedBookings.length > 0) {
      const passengerIds = Array.from(
        new Set(confirmedBookings.map((b) => b.passengerId)),
      );
      const users = await this._userRepository.findByIds(passengerIds);
      const userMap = new Map(users.map((u) => [u.id, u]));

      passengers = await Promise.all(
        confirmedBookings.map(async (b) => {
          const user = userMap.get(b.passengerId);
          let profilePhoto = user?.profilePhoto ?? '';
          if (profilePhoto && !profilePhoto.startsWith('http')) {
            profilePhoto = await this._profilePhotoStorage.getUrl(profilePhoto);
          }

          return {
            bookingId: b.id,
            passengerId: b.passengerId,
            firstName:
              user?.firstName ?? b.passengerSnapshot?.firstName ?? 'Passenger',
            lastName: user?.lastName ?? b.passengerSnapshot?.lastName ?? '',
            phone: user?.phone ?? b.passengerSnapshot?.phone,
            profilePhoto,
            seatsRequested: b.seatsRequested,
            totalPrice: b.totalPrice,
            status: b.status,
          };
        }),
      );
    }
    return {
      ride,
      viewerRole: isDriver ? 'driver' : 'passenger',
      liveLocation,
      myBooking: callerBooking
        ? {
            id: callerBooking.id,
            seatsRequested: callerBooking.seatsRequested,
            totalPrice: callerBooking.totalPrice,
            status: callerBooking.status,
          }
        : null,
      passengers,
    };
  }
}
