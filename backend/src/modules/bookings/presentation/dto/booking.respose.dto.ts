import type { BookingStatus } from '../../domain/enums/booking.enums';
import type { RideStatus } from '../../../rides/domain/enums/ride.enums';

export interface BookingLocationDto {
  placeId: string;
  name: string;
  address: string;
  coordinates: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface BookingDriverSnapshotDto {
  firstName: string;
  lastName: string;
  profilePhoto: string;
  phone?: string;
}

export interface BookingPassengerSnapshotDto {
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  profilePhoto?: string;
}

export interface BookingVehicleSnapshotDto {
  brand: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  vehiclePhoto: string;
}

export interface BookingRideSnapshotDto {
  origin: BookingLocationDto;
  destination: BookingLocationDto;
  stops: BookingLocationDto[];
  departureTime: Date;
  pickupInstructions?: string;
}

export class BookingResponseDto {
  id: string;
  rideId: string;
  passengerId: string;
  driverId: string;

  seatsRequested: number;
  pricePerSeat: number;
  totalPrice: number;

  passengerSnapshot?: BookingPassengerSnapshotDto;
  driverSnapshot: BookingDriverSnapshotDto;
  vehicleSnapshot: BookingVehicleSnapshotDto;
  rideSnapshot: BookingRideSnapshotDto;

  message?: string;
  rideStatus?: RideStatus;
  rejectionReason?: string;
  status: BookingStatus;

  createdAt: Date;
  updatedAt: Date;
}
