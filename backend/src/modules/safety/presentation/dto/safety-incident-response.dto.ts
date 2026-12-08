import type { SafetyLocationSnapshot } from '../../domain/entities/safety-incident.entity';
import type {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../domain/enums/safety.enums';
import type { SafetyIncidentCounts } from '../../domain/repositories/safety-incident.repository';

export interface SafetyIncidentResponseDto {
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
}

export interface PaginatedSafetyIncidentsResponseDto {
  incidents: SafetyIncidentResponseDto[];
  counts: SafetyIncidentCounts;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
