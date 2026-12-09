import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';

export const GET_SAFETY_INCIDENT_DETAILS_USE_CASE = Symbol(
  'GET_SAFETY_INCIDENT_DETAILS_USE_CASE',
);

export interface IGetSafetyIncidentDetailsUseCase {
  execute(userId: string, incidentId: string): Promise<SafetyIncidentEntity>;
}
