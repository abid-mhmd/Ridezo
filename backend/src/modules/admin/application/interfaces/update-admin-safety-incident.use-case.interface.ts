import type { UpdateAdminSafetyIncidentDto } from '../dto/update-admin-safety-incident.dto';
import type { AdminSafetyIncidentItem } from './list-admin-safety-incidents.use-case.interface';

export const UPDATE_ADMIN_SAFETY_INCIDENT_USE_CASE = Symbol(
  'UPDATE_ADMIN_SAFETY_INCIDENT_USE_CASE',
);

export interface IUpdateAdminSafetyIncidentUseCase {
  execute(
    adminId: string,
    incidentId: string,
    dto: UpdateAdminSafetyIncidentDto,
  ): Promise<AdminSafetyIncidentItem>;
}
