import type { AdminSafetyIncidentItem } from './list-admin-safety-incidents.use-case.interface';

export const GET_ADMIN_SAFETY_INCIDENT_DETAILS_USE_CASE = Symbol(
  'GET_ADMIN_SAFETY_INCIDENT_DETAILS_USE_CASE',
);

export interface IGetAdminSafetyIncidentDetailsUseCase {
  execute(incidentId: string): Promise<AdminSafetyIncidentItem>;
}
