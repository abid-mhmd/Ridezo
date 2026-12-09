import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import { SafetyIncidentStatus } from '../../../safety/domain/enums/safety.enums';
import {
  SAFETY_INCIDENT_REPOSITORY,
  type ISafetyIncidentRepository,
} from '../../../safety/domain/repositories/safety-incident.repository';
import type { UpdateAdminSafetyIncidentDto } from '../dto/update-admin-safety-incident.dto';
import {
  GET_ADMIN_SAFETY_INCIDENT_DETAILS_USE_CASE,
  type IGetAdminSafetyIncidentDetailsUseCase,
} from '../interfaces/get-admin-safety-incident-details.use-case.interface';
import type { AdminSafetyIncidentItem } from '../interfaces/list-admin-safety-incidents.use-case.interface';
import type { IUpdateAdminSafetyIncidentUseCase } from '../interfaces/update-admin-safety-incident.use-case.interface';

@Injectable()
export class UpdateAdminSafetyIncidentUseCase implements IUpdateAdminSafetyIncidentUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,

    @Inject(GET_ADMIN_SAFETY_INCIDENT_DETAILS_USE_CASE)
    private readonly _getDetailsUseCase: IGetAdminSafetyIncidentDetailsUseCase,

    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    adminId: string,
    incidentId: string,
    dto: UpdateAdminSafetyIncidentDto,
  ): Promise<AdminSafetyIncidentItem> {
    const existing = await this._incidentRepository.findById(incidentId);
    if (!existing) {
      throw new NotFoundException('Safety incident not found.');
    }

    const isClosing =
      dto.status === SafetyIncidentStatus.RESOLVED ||
      dto.status === SafetyIncidentStatus.DISMISSED;

    const resolutionNote =
      dto.resolutionNote !== undefined
        ? dto.resolutionNote.trim() || null
        : existing.resolutionNote;

    await this._incidentRepository.updateStatusAndResolution(incidentId, {
      status: dto.status,
      resolutionNote,
      resolvedBy: isClosing ? adminId : existing.resolvedBy,
      resolvedAt: isClosing ? new Date() : existing.resolvedAt,
    });

    // Notify reporter when status changes
    void this._createNotificationUseCase
      .execute({
        recipientId: existing.reporterId,
        actorId: adminId,
        category: NotificationCategory.SAFETY,
        type: NotificationType.SAFETY_ALERT,
        title: `Safety Incident ${dto.status.toUpperCase()}`,
        body:
          resolutionNote ||
          `Your safety incident status was updated to ${dto.status}.`,
        metadata: {
          ...(existing.rideId ? { rideId: existing.rideId } : {}),
          actionUrl: existing.rideId
            ? `/rides/${existing.rideId}/safety`
            : '/safety',
        },
      })
      .catch(() => undefined);

    return this._getDetailsUseCase.execute(incidentId);
  }
}
