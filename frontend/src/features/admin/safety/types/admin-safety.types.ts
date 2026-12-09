import type {
  SafetyIncidentCategory,
  SafetyIncidentCounts,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
  SafetyLocationSnapshot,
} from '../../../safety/types/safety.types';

export interface AdminSafetyUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface AdminSafetyRideSummary {
  id: string;
  originName: string;
  destinationName: string;
  departureTime: string;
  status: string;
}

export interface AdminSafetyIncident {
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
  reporter: AdminSafetyUserSummary | null;
  reportedUser: AdminSafetyUserSummary | null;
  resolvedByUser: AdminSafetyUserSummary | null;
  ride: AdminSafetyRideSummary | null;
}

export interface AdminSafetyIncidentsListResult {
  incidents: AdminSafetyIncident[];
  counts: SafetyIncidentCounts;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminSafetyIncidentsQueryParams {
  page?: number;
  limit?: number;
  type?: SafetyIncidentType | '';
  status?: SafetyIncidentStatus | '';
  severity?: SafetyIncidentSeverity | '';
  search?: string;
}

export interface UpdateAdminSafetyIncidentPayload {
  status: SafetyIncidentStatus;
  resolutionNote?: string;
}
