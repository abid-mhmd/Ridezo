import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import type { SafetyIncidentCounts } from '../../domain/repositories/safety-incident.repository';
import type { ListSafetyIncidentsQueryDto } from '../dto/list-safety-incident-query.dto';

export const LIST_MY_SAFETY_INCIDENTS_USE_CASE = Symbol(
  'LIST_MY_SAFETY_INCIDENTS_USE_CASE',
);

export interface ListMySafetyIncidentsResult {
  items: SafetyIncidentEntity[];
  total: number;
  counts: SafetyIncidentCounts;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IListMySafetyIncidentsUseCase {
  execute(
    userId: string,
    query: ListSafetyIncidentsQueryDto,
  ): Promise<ListMySafetyIncidentsResult>;
}
