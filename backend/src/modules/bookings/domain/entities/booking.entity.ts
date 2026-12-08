import { RideStatus } from '../../../rides/domain/enums/ride.enums';
import { BookingStatus } from '../enums/booking.enums';

export type PassengerGender = 'male' | 'female' | 'other';

export interface BookingPassengerDetail {
  name?: string;
  gender: PassengerGender;
  age: number;
}

export interface CoPassengerGenderSummary {
  totalBooked: number;
  male: number;
  female: number;
  other: number;
}
export interface BookingDriverSnapshot {
  firstName: string;
  lastName: string;
  profilePhoto: string;
  phone?: string;
}

export interface BookingPassengerSnapshot {
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  profilePhoto?: string;
}

export interface BookingVehicleSnapshot {
  brand: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  vehiclePhoto: string;
}
export interface BookingLocationSnapshot {
  placeId: string;
  name: string;
  address: string;
  coordinates: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface BookingRideSnapshot {
  origin: BookingLocationSnapshot;
  destination: BookingLocationSnapshot;
  stops: BookingLocationSnapshot[];
  departureTime: Date;
  pickupInstructions?: string;
}

export interface BookingEntity {
  id: string;
  rideId: string;
  passengerId: string;
  driverId: string;
  seatsRequested: number;
  pricePerSeat: number;
  totalPrice: number;
  passengerSnapshot?: BookingPassengerSnapshot;
  driverSnapshot: BookingDriverSnapshot;
  vehicleSnapshot: BookingVehicleSnapshot;
  rideSnapshot: BookingRideSnapshot;
  passengers: BookingPassengerDetail[];
  message?: string;
  rideStatus?: RideStatus;
  rejectionReason?: string;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}
