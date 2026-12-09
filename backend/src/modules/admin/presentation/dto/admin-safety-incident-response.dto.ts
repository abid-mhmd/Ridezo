import type { SafetyLocationSnapshot } from '../../../safety/domain/entities/safety-incident.entity';
import type {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../../safety/domain/enums/safety.enums';
import type { SafetyIncidentCounts } from '../../../safety/domain/repositories/safety-incident.repository';

export interface AdminSafetyUserResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface AdminSafetyRideResponseDto {
  id: string;
  originName: string;
  destinationName: string;
  departureTime: string;
  status: string;
}

export interface AdminSafetyIncidentResponseDto {
  id: string;
  rideId: string | null;
  reporterId: string;
  reportedUserId: string | null;
  type: SafetyIncidentType;
  category: SafetyIncidentCategory;
  severity: SafetyIncidentSeverity;
  status: SafetyIncidentStatus;
  description: string;
  location: SafetyLocationSnapshot | null;
  safetyConfirmedAt: string | null;
  safetyConfirmationNote: string | null;
  resolutionNote: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: AdminSafetyUserResponseDto | null;
  reportedUser: AdminSafetyUserResponseDto | null;
  resolvedByUser: AdminSafetyUserResponseDto | null;
  ride: AdminSafetyRideResponseDto | null;
}

export interface PaginatedAdminSafetyIncidentsResponseDto {
  incidents: AdminSafetyIncidentResponseDto[];
  counts: SafetyIncidentCounts;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
