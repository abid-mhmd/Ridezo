import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../domain/enums/safety.enums';
import {
  SAFETY_INCIDENT_REPOSITORY,
  type ISafetyIncidentRepository,
} from '../../domain/repositories/safety-incident.repository';
import type { ConfirmSafetyDto } from '../dto/confirm-safety.dto';

export const CONFIRM_SAFETY_USE_CASE = Symbol('CONFIRM_SAFETY_USE_CASE');

@Injectable()
export class ConfirmSafetyUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,
  ) {}

  async execute(
    userId: string,
    dto: ConfirmSafetyDto,
  ): Promise<SafetyIncidentEntity> {
    const now = new Date();
    const note = dto.note?.trim() || 'User confirmed they are safe.';

    // 1. If a specific incidentId was passed, confirm safety on that incident
    if (dto.incidentId) {
      const existing = await this._incidentRepository.findById(dto.incidentId);
      if (!existing) {
        throw new NotFoundException('Safety incident not found.');
      }
      if (existing.reporterId !== userId) {
        throw new ForbiddenException(
          'You can only confirm safety on your own incident.',
        );
      }
      const updated = await this._incidentRepository.markSafetyConfirmed(
        existing.id,
        now,
        note,
      );
      return updated ?? existing;
    }

    // 2. Otherwise check if the user has an open SOS (for this ride or latest)
    const openSos = await this._incidentRepository.findLatestOpenSosByReporter(
      userId,
      dto.rideId,
    );

    if (openSos) {
      const updated = await this._incidentRepository.markSafetyConfirmed(
        openSos.id,
        now,
        note,
      );
      return updated ?? openSos;
    }

    // 3. No open SOS — log a resolved "I'm Safe" check-in record
    return this._incidentRepository.create({
      rideId: dto.rideId ?? null,
      reporterId: userId,
      type: SafetyIncidentType.SAFETY_REPORT,
      category: SafetyIncidentCategory.OTHER,
      severity: SafetyIncidentSeverity.LOW,
      status: SafetyIncidentStatus.RESOLVED,
      description: note,
      safetyConfirmedAt: now,
      safetyConfirmationNote: note,
    });
  }
}