import { Inject, Injectable } from '@nestjs/common';

import {
  SAFETY_INCIDENT_REPOSITORY,
  type ISafetyIncidentRepository,
} from '../../domain/repositories/safety-incident.repository';
import type { ListSafetyIncidentsQueryDto } from '../dto/list-safety-incident-query.dto';

export const LIST_MY_SAFETY_INCIDENTS_USE_CASE = Symbol(
  'LIST_MY_SAFETY_INCIDENTS_USE_CASE',
);

@Injectable()
export class ListMySafetyIncidentsUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,
  ) {}

  async execute(userId: string, query: ListSafetyIncidentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const result = await this._incidentRepository.findMany({
      page,
      limit,
      reporterId: userId,
      type: query.type,
      status: query.status,
      severity: query.severity,
      search: query.search,
    });

    return {
      ...result,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(result.total / limit)),
    };
  }
}
