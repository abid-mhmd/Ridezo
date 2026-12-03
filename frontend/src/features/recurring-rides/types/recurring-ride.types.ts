import type {
  RideLocation,
  RidePreferences,
} from '../../rides/types/ride.types';

export type RecurringRideStatus = 'active' | 'paused' | 'cancelled';

export type RecurringSubscriptionStatus =
  'pending' | 'approved' | 'rejected' | 'cancelled';

export interface RecurringRideDriver {
  id: string;
  firstName: string;
  lastName: string;
  profilePhoto: string;
  rating: number;
  reviewCount: number;
  completedRideCount: number;
  identityVerificationStatus: string;
  languages: string[];
}

export interface RecurringRideVehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  vehiclePhoto: string;
  verificationStatus: string;
}

export interface RecurringRide {
  id: string;
  driverId: string;
  vehicleId: string;
  driver?: RecurringRideDriver;
  vehicle?: RecurringRideVehicle;
  origin: RideLocation;
  destination: RideLocation;
  stops: RideLocation[];
  daysOfWeek: number[];
  departureTime: string;
  timezone: string;
  startDate: string;
  endDate: string | null;
  totalSeats: number;
  pricePerSeat: number;
  preferences: RidePreferences;
  pickupInstructions: string;
  generateAheadDays: number;
  lastGeneratedDate: string | null;
  status: RecurringRideStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpcomingGeneratedRide {
  id: string;
  occurrenceDate?: string;
  departureTime: string;
  totalSeats: number;
  availableSeats: number;
  pricePerSeat: number;
  status: string;
}

export interface RecurringPassengerSummary {
  id: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  profilePhoto: string;
  rating: number;
  completedRideCount: number;
  identityVerificationStatus: string;
}

export interface RecurringSubscription {
  id: string;
  recurringRideId: string;
  passengerId: string;
  driverId: string;
  passenger?: RecurringPassengerSummary;
  seatsRequested: number;
  daysOfWeek: number[];
  message: string;
  rejectionReason: string;
  status: RecurringSubscriptionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringRideDetails {
  schedule: RecurringRide;
  upcomingRides: UpcomingGeneratedRide[];
  subscriptions: RecurringSubscription[];
}

export interface CreateRecurringRidePayload {
  vehicleId: string;
  origin: RideLocation;
  destination: RideLocation;
  stops?: RideLocation[];
  daysOfWeek: number[];
  departureTime: string;
  startDate?: string;
  endDate?: string | null;
  totalSeats: number;
  pricePerSeat: number;
  preferences?: RidePreferences;
  pickupInstructions?: string;
  generateAheadDays?: number;
}

export interface CreateRecurringSubscriptionPayload {
  seatsRequested: number;
  daysOfWeek: number[];
  message?: string;
}

export interface RecurringPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
