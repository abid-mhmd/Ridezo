import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import {
  SAFETY_INCIDENT_REPOSITORY,
  type ISafetyIncidentRepository,
} from '../../domain/repositories/safety-incident.repository';
import type { IGetSafetyIncidentDetailsUseCase } from '../interfaces/get-safety-incident-details.use-case.interface';

@Injectable()
export class GetSafetyIncidentDetailsUseCase implements IGetSafetyIncidentDetailsUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,
  ) {}

  async execute(
    userId: string,
    incidentId: string,
  ): Promise<SafetyIncidentEntity> {
    const incident = await this._incidentRepository.findById(incidentId);
    if (!incident) {
      throw new NotFoundException('Safety incident not found.');
    }
    if (incident.reporterId !== userId) {
      throw new ForbiddenException(
        'You do not have access to this safety incident.',
      );
    }
    return incident;
  }
}
