import { Inject, Injectable } from '@nestjs/common';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
  type CreateBookingData,
} from '../../domain/repositories/booking.repository';
import type { BookingEntity } from '../../domain/entities/booking.entity';
import { BookingStatus } from '../../domain/enums/booking.enums';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
import { RideStatus } from '../../../rides/domain/enums/ride.enums';
import type { CreateBookingDto } from '../dto/create-booking.dto';
import type { ICreateBookingUseCase } from '../interfaces/create-booking.use-case.inteface';
import {
  PROFILE_PHOTO_STORAGE,
  type IProfilePhotoStorage,
} from '../../../users/application/ports/profile-photo-storage';
import {
  VEHICLE_PHOTO_STORAGE,
  type IVehiclePhotoStorage,
} from '../../../vehicles/application/ports/vehicle-photo-storage';
import { Money } from '../../../../common/domain/value-objects/money.vo';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';

export class RideNotFoundError extends Error {
  constructor() {
    super('Ride not found.');
    this.name = 'RideNotFoundError';
  }
}

export class CannotBookOwnRideError extends Error {
  constructor() {
    super('You cannot book your own ride.');
    this.name = 'CannotBookOwnRideError';
  }
}

export class RideNotAvailableError extends Error {
  constructor() {
    super('This ride is not available for booking.');
    this.name = 'RideNotAvailableError';
  }
}

export class InsufficientSeatsError extends Error {
  constructor() {
    super('Not enough available seats.');
    this.name = 'InsufficientSeatsError';
  }
}

export class DuplicateBookingError extends Error {
  constructor() {
    super('You already have an active booking for this ride.');
    this.name = 'DuplicateBookingError';
  }
}

export class RideDetailsUnavailableError extends Error {
  constructor() {
    super('Ride driver or vehicle information is unavailable.');
    this.name = 'RideDetailsUnavailableError';
  }
}

export class InvalidPassengerDetailsError extends Error {
  constructor() {
    super('Gender and age must be provided for every requested seat.');
    this.name = 'InvalidPassengerDetailsError';
  }
}

@Injectable()
export class CreateBookingUseCase implements ICreateBookingUseCase {
  constructor(
    @Inject(BOOKING_REPOSITORY)
    private readonly bookingRepository: IBookingRepository,
    @Inject(RIDE_REPOSITORY)
    private readonly rideRepository: IRideRepository,
    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly profilePhotoStorage: IProfilePhotoStorage,
    @Inject(VEHICLE_PHOTO_STORAGE)
    private readonly vehiclePhotoStorage: IVehiclePhotoStorage,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  private extractObjectKey(value: string): string {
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

  private async resolvePhotoUrl(
    value: string | undefined,
    storage: { getUrl(objectKey: string): Promise<string> },
  ): Promise<string> {
    if (!value) return '';
    const objectKey = this.extractObjectKey(value);
    if (!objectKey) return '';
    return storage.getUrl(objectKey);
  }

  async execute(
    passengerId: string,
    dto: CreateBookingDto,
  ): Promise<BookingEntity> {
    const ride = await this.rideRepository.findById(dto.rideId);

    if (!ride) {
      throw new RideNotFoundError();
    }

    if (ride.driverId === passengerId) {
      throw new CannotBookOwnRideError();
    }

    if (
      ride.status !== RideStatus.SCHEDULED ||
      ride.departureTime.getTime() <= Date.now()
    ) {
      throw new RideNotAvailableError();
    }

    if (ride.availableSeats < dto.seatsRequested) {
      throw new InsufficientSeatsError();
    }

    if (!dto.passengers || dto.passengers.length !== dto.seatsRequested) {
      throw new InvalidPassengerDetailsError();
    }

    const existingBooking =
      await this.bookingRepository.findActiveByPassengerAndRide(
        passengerId,
        dto.rideId,
      );

    if (existingBooking) {
      throw new DuplicateBookingError();
    }

    const pricePerSeat = Money.create(ride.pricePerSeat);
    const totalPrice = pricePerSeat.multiply(dto.seatsRequested);

    if (!ride.driver || !ride.vehicle) {
      throw new RideDetailsUnavailableError();
    }

    const driverKey = ride.driver.profilePhoto
      ? this.extractObjectKey(ride.driver.profilePhoto)
      : '';
    const vehicleKey = ride.vehicle.vehiclePhoto
      ? this.extractObjectKey(ride.vehicle.vehiclePhoto)
      : '';

    const bookingData: CreateBookingData = {
      rideId: ride.id,
      passengerId,
      driverId: ride.driverId,
      seatsRequested: dto.seatsRequested,
      pricePerSeat: pricePerSeat.getAmount(),
      totalPrice: totalPrice.getAmount(),
      message: dto.message,
      status: BookingStatus.PENDING,
      passengers: dto.passengers.map((p) => ({
        ...(p.name?.trim() && { name: p.name.trim() }),
        gender: p.gender,
        age: p.age,
      })),

      driverSnapshot: {
        firstName: ride.driver.firstName,
        lastName: ride.driver.lastName,
        profilePhoto: driverKey,
      },

      vehicleSnapshot: {
        brand: ride.vehicle.brand,
        model: ride.vehicle.model,
        year: ride.vehicle.year,
        color: ride.vehicle.color,
        registrationNumber: ride.vehicle.registrationNumber,
        vehiclePhoto: vehicleKey,
      },
      rideSnapshot: {
        origin: ride.origin,
        destination: ride.destination,
        stops: ride.stops,
        departureTime: ride.departureTime,
        pickupInstructions: ride.pickupInstructions,
      },
    };

    const reserved = await this.rideRepository.reserveSeats(
      ride.id,
      dto.seatsRequested,
    );

    if (!reserved) {
      throw new InsufficientSeatsError();
    }

    let booking: BookingEntity;
    try {
      booking = await this.bookingRepository.create(bookingData);
      const routeLabel = `${ride.origin.name.split(',')[0]} → ${ride.destination.name.split(',')[0]}`;

      void this.createNotificationUseCase
        .execute({
          recipientId: ride.driverId,
          actorId: passengerId,
          category: NotificationCategory.BOOKING,
          type: NotificationType.BOOKING_REQUESTED,
          title: 'New Booking Request',
          body: `A passenger requested ${dto.seatsRequested} seat${dto.seatsRequested > 1 ? 's' : ''} for your ride (${routeLabel}).`,
          metadata: {
            rideId: ride.id,
            bookingId: booking.id,
            routeLabel,
            actionUrl: `/rides/${ride.id}/requests?tab=pending`,
          },
        })
        .catch(() => undefined);
    } catch (error) {
      await this.rideRepository.releaseSeats(ride.id, dto.seatsRequested);
      throw error;
    }

    const [driverPhoto, vehiclePhoto] = await Promise.all([
      this.resolvePhotoUrl(
        booking.driverSnapshot?.profilePhoto,
        this.profilePhotoStorage,
      ),
      this.resolvePhotoUrl(
        booking.vehicleSnapshot?.vehiclePhoto,
        this.vehiclePhotoStorage,
      ),
    ]);

    return {
      ...booking,
      driverSnapshot: {
        ...booking.driverSnapshot,
        profilePhoto: driverPhoto,
      },
      vehicleSnapshot: {
        ...booking.vehicleSnapshot,
        vehiclePhoto,
      },
    };
  }
}
