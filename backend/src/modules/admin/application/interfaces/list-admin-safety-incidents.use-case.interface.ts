import type { SafetyIncidentEntity } from '../../../safety/domain/entities/safety-incident.entity';
import type { SafetyIncidentCounts } from '../../../safety/domain/repositories/safety-incident.repository';
import type { AdminSafetyIncidentQueryDto } from '../dto/admin-safety-incident-query.dto';

export const LIST_ADMIN_SAFETY_INCIDENTS_USE_CASE = Symbol(
  'LIST_ADMIN_SAFETY_INCIDENTS_USE_CASE',
);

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
  departureTime: Date;
  status: string;
}

export interface AdminSafetyIncidentItem {
  incident: SafetyIncidentEntity;
  reporter: AdminSafetyUserSummary | null;
  reportedUser: AdminSafetyUserSummary | null;
  resolvedByUser: AdminSafetyUserSummary | null;
  ride: AdminSafetyRideSummary | null;
}

export interface ListAdminSafetyIncidentsResult {
  items: AdminSafetyIncidentItem[];
  counts: SafetyIncidentCounts;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IListAdminSafetyIncidentsUseCase {
  execute(
    query: AdminSafetyIncidentQueryDto,
  ): Promise<ListAdminSafetyIncidentsResult>;
}
