import type {
  SafetyIncidentEntity,
  SafetyLocationSnapshot,
} from '../entities/safety-incident.entity';
import type {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../enums/safety.enums';

export const SAFETY_INCIDENT_REPOSITORY = Symbol('SAFETY_INCIDENT_REPOSITORY');

export interface CreateSafetyIncidentData {
  rideId?: string | null;
  reporterId: string;
  reportedUserId?: string | null;
  type: SafetyIncidentType;
  category: SafetyIncidentCategory;
  severity: SafetyIncidentSeverity;
  status?: SafetyIncidentStatus;
  description: string;
  location?: SafetyLocationSnapshot | null;
  safetyConfirmedAt?: Date | null;
  safetyConfirmationNote?: string | null;
}

export interface FindSafetyIncidentsParams {
  page: number;
  limit: number;
  reporterId?: string;
  rideId?: string;
  type?: SafetyIncidentType;
  status?: SafetyIncidentStatus;
  severity?: SafetyIncidentSeverity;
  search?: string;
}

export interface SafetyIncidentCounts {
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  dismissed: number;
  criticalSos: number;
}

export interface PaginatedSafetyIncidentsResult {
  items: SafetyIncidentEntity[];
  total: number;
  counts: SafetyIncidentCounts;
}

export interface UpdateSafetyIncidentResolutionData {
  status: SafetyIncidentStatus;
  resolutionNote?: string | null;
  resolvedBy?: string | null;
  resolvedAt?: Date | null;
}

export interface ISafetyIncidentRepository {
  create(data: CreateSafetyIncidentData): Promise<SafetyIncidentEntity>;
  findById(id: string): Promise<SafetyIncidentEntity | null>;
  findLatestOpenSosByReporter(
    reporterId: string,
    rideId?: string,
  ): Promise<SafetyIncidentEntity | null>;
  markSafetyConfirmed(
    id: string,
    confirmedAt: Date,
    note?: string | null,
  ): Promise<SafetyIncidentEntity | null>;
  findMany(
    params: FindSafetyIncidentsParams,
  ): Promise<PaginatedSafetyIncidentsResult>;
  updateStatusAndResolution(
    id: string,
    data: UpdateSafetyIncidentResolutionData,
  ): Promise<SafetyIncidentEntity | null>;
}
