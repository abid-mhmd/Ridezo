import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
import {
  SAFETY_INCIDENT_REPOSITORY,
  type ISafetyIncidentRepository,
} from '../../../safety/domain/repositories/safety-incident.repository';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import type { IGetAdminSafetyIncidentDetailsUseCase } from '../interfaces/get-admin-safety-incident-details.use-case.interface';
import type {
  AdminSafetyIncidentItem,
  AdminSafetyUserSummary,
} from '../interfaces/list-admin-safety-incidents.use-case.interface';

@Injectable()
export class GetAdminSafetyIncidentDetailsUseCase implements IGetAdminSafetyIncidentDetailsUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,

    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,

    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
  ) {}

  async execute(incidentId: string): Promise<AdminSafetyIncidentItem> {
    const incident = await this._incidentRepository.findById(incidentId);
    if (!incident) {
      throw new NotFoundException('Safety incident not found.');
    }

    const userIds = [
      ...new Set(
        [
          incident.reporterId,
          incident.reportedUserId,
          incident.resolvedBy,
        ].filter((id): id is string => Boolean(id)),
      ),
    ];

    const [users, ride] = await Promise.all([
      userIds.length > 0 ? this._userRepository.findByIds(userIds) : [],
      incident.rideId ? this._rideRepository.findById(incident.rideId) : null,
    ]);

    const userMap = new Map<string, AdminSafetyUserSummary>(
      users.map((u) => [
        u.id,
        {
          id: u.id,
          firstName: u.firstName,
          lastName: u.lastName ?? '',
          email: u.email,
          phone: u.phone,
        },
      ]),
    );

    return {
      incident,
      reporter: userMap.get(incident.reporterId) ?? null,
      reportedUser: incident.reportedUserId
        ? (userMap.get(incident.reportedUserId) ?? null)
        : null,
      resolvedByUser: incident.resolvedBy
        ? (userMap.get(incident.resolvedBy) ?? null)
        : null,
      ride: ride
        ? {
            id: ride.id,
            originName: ride.origin.name,
            destinationName: ride.destination.name,
            departureTime: ride.departureTime,
            status: ride.status,
          }
        : null,
    };
  }
}
