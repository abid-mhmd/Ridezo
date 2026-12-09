import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../domain/repositories/booking.repository';
import type { BookingEntity } from '../../domain/entities/booking.entity';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
import {
  PROFILE_PHOTO_STORAGE,
  type IProfilePhotoStorage,
} from '../../../users/application/ports/profile-photo-storage';
import {
  VEHICLE_PHOTO_STORAGE,
  type IVehiclePhotoStorage,
} from '../../../vehicles/application/ports/vehicle-photo-storage';
import type { IGetBookingByIdUseCase } from '../interfaces/get-booking-by-id.use-case.interface';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';

@Injectable()
export class GetBookingByIdUseCase implements IGetBookingByIdUseCase {
  constructor(
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,

    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,

    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,

    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly _profilePhotoStorage: IProfilePhotoStorage,

    @Inject(VEHICLE_PHOTO_STORAGE)
    private readonly _vehiclePhotoStorage: IVehiclePhotoStorage,
  ) {}

  private _extractObjectKey(value: string): string {
    if (!value.startsWith('http://') && !value.startsWith('https://')) {
      return value;
    }

    try {
      const parsed = new URL(value);
      return decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
    } catch {
      return value;
    }
  }

  private async _resolvePhotoUrl(
    value: string | undefined,
    storage: { getUrl(objectKey: string): Promise<string> },
  ): Promise<string> {
    if (!value) return '';
    const objectKey = this._extractObjectKey(value);
    if (!objectKey) return '';
    return storage.getUrl(objectKey);
  }

  async execute(bookingId: string, userId: string): Promise<BookingEntity> {
    const booking = await this._bookingRepository.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.passengerId !== userId && booking.driverId !== userId) {
      throw new ForbiddenException('You do not have access to this booking.');
    }

    const [driver, passenger, ride] = await Promise.all([
      this._userRepository.findById(booking.driverId),
      this._userRepository.findById(booking.passengerId),
      this._rideRepository.findById(booking.rideId),
    ]);

    const [driverPhoto, vehiclePhoto, passengerPhoto] = await Promise.all([
      this._resolvePhotoUrl(
        driver?.profilePhoto || booking.driverSnapshot?.profilePhoto,
        this._profilePhotoStorage,
      ),
      this._resolvePhotoUrl(
        booking.vehicleSnapshot?.vehiclePhoto,
        this._vehiclePhotoStorage,
      ),
      this._resolvePhotoUrl(passenger?.profilePhoto, this._profilePhotoStorage),
    ]);

    return {
      ...booking,
      rideStatus: ride?.status,
      driverSnapshot: {
        ...booking.driverSnapshot,
        profilePhoto: driverPhoto,
        phone: driver?.phone ?? booking.driverSnapshot?.phone ?? '',
      },
      ...(passenger && {
        passengerSnapshot: {
          firstName: passenger.firstName,
          lastName: passenger.lastName,
          email: passenger.email,
          phone: passenger.phone,
          profilePhoto: passengerPhoto,
        },
      }),
      vehicleSnapshot: {
        ...booking.vehicleSnapshot,
        vehiclePhoto,
      },
    };
  }
}
