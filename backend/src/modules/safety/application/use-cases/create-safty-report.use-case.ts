import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import {
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../domain/enums/safety.enums';
import {
  SAFETY_INCIDENT_REPOSITORY,
  type ISafetyIncidentRepository,
} from '../../domain/repositories/safety-incident.repository';
import type { CreateSafetyReportDto } from '../dto/create-safety-report.dto';
import type { ICreateSafetyReportUseCase } from '../interfaces/create-safety-report.use-case.interface';

@Injectable()
export class CreateSafetyReportUseCase implements ICreateSafetyReportUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
  ) {}

  async execute(
    userId: string,
    dto: CreateSafetyReportDto,
  ): Promise<SafetyIncidentEntity> {
    let reportedUserId = dto.reportedUserId ?? null;

    if (dto.rideId) {
      const ride = await this._rideRepository.findById(dto.rideId);
      if (!ride) {
        throw new NotFoundException('Ride not found.');
      }
      if (!reportedUserId && ride.driverId !== userId) {
        reportedUserId = ride.driverId;
      }
    }

    const location =
      typeof dto.lat === 'number' && typeof dto.lng === 'number'
        ? { lat: dto.lat, lng: dto.lng, address: dto.address ?? null }
        : null;

    return this._incidentRepository.create({
      rideId: dto.rideId ?? null,
      reporterId: userId,
      reportedUserId,
      type: SafetyIncidentType.SAFETY_REPORT,
      category: dto.category,
      severity: dto.severity ?? SafetyIncidentSeverity.MEDIUM,
      status: SafetyIncidentStatus.OPEN,
      description: dto.description.trim(),
      location,
    });
  }
}
