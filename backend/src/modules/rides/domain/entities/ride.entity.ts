import { RideStatus } from '../enums/ride.enums';

import type {
  SmokingPreference,
  PetPreference,
  SeatingComfortPreference,
  ClimateControlPreference,
} from '../../../users/domain/enums/user.enums';

export interface RideCoordinates {
  type: 'Point';
  coordinates: [number, number];
}

export interface RideLocation {
  placeId: string;
  name: string;
  address: string;
  coordinates: RideCoordinates;
}

export interface RidePreferences {
  smoking?: SmokingPreference;
  pets?: PetPreference;
  seatingComfort?: SeatingComfortPreference;
  climateControl?: ClimateControlPreference;
}
export interface CoPassengerGenderSummary {
  totalBooked: number;
  male: number;
  female: number;
  other: number;
}

export interface RideEntity {
  id: string;
  driverId: string;
  vehicleId: string;
  recurringRideId?: string;
  occurrenceDate?: string;
  driver?: RideDriverSummary;
  vehicle?: RideVehicleSummary;
  origin: RideLocation;
  destination: RideLocation;
  stops: RideLocation[];
  departureTime: Date;
  estimatedArrivalTime?: Date;
  coPassengerSummary?: CoPassengerGenderSummary;
  totalSeats: number;
  availableSeats: number;
  pricePerSeat: number;
  preferences: RidePreferences;
  pickupInstructions?: string;
  status: RideStatus;
  startedAt?: Date | null;
  completedAt?: Date | null;
  lastKnownLocation?: RideLiveLocation | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RideDriverSummary {
  id: string;
  firstName: string;
  lastName: string;
  phone?: string;
  profilePhoto: string;
  rating: number;
  reviewCount: number;
  completedRideCount: number;
  identityVerificationStatus: string;
  languages: string[];
}

export interface RideVehicleSummary {
  id: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  vehiclePhoto: string;
  verificationStatus: string;
}

export interface RideLiveLocation {
  lat: number;
  lng: number;
  speedKmh?: number | null;
  heading?: number | null;
  accuracy?: number | null;
  updatedAt: Date;
}
