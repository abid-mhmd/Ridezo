export type SafetyIncidentType = 'sos' | 'safety_report';

export type SafetyIncidentCategory =
  'emergency_sos' | 'unsafe_driving' | 'harassment' | 'vehicle_issue' | 'other';

export type SafetyIncidentSeverity = 'low' | 'medium' | 'high' | 'critical';

export type SafetyIncidentStatus =
  'open' | 'investigating' | 'resolved' | 'dismissed';

export interface SafetyLocationSnapshot {
  lat: number;
  lng: number;
  address?: string | null;
}

export interface SafetyIncident {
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

export interface SafetyIncidentCounts {
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  dismissed: number;
  criticalSos: number;
}

export interface PaginatedSafetyIncidentsResult {
  incidents: SafetyIncident[];
  counts: SafetyIncidentCounts;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TriggerSosPayload {
  rideId: string;
  note?: string;
  lat?: number;
  lng?: number;
  address?: string;
}

export interface ConfirmSafetyPayload {
  incidentId?: string;
  rideId?: string;
  note?: string;
}

export interface CreateSafetyReportPayload {
  rideId?: string;
  reportedUserId?: string;
  category: SafetyIncidentCategory;
  severity?: SafetyIncidentSeverity;
  description: string;
  lat?: number;
  lng?: number;
  address?: string;
}

export interface ListMySafetyIncidentsParams {
  page?: number;
  limit?: number;
  type?: SafetyIncidentType | '';
  status?: SafetyIncidentStatus | '';
  severity?: SafetyIncidentSeverity | '';
  search?: string;
}
