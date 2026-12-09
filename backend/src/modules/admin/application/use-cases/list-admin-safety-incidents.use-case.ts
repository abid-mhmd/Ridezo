import { Inject, Injectable } from '@nestjs/common';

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
import type { AdminSafetyIncidentQueryDto } from '../dto/admin-safety-incident-query.dto';
import type {
  AdminSafetyIncidentItem,
  AdminSafetyRideSummary,
  AdminSafetyUserSummary,
  IListAdminSafetyIncidentsUseCase,
  ListAdminSafetyIncidentsResult,
} from '../interfaces/list-admin-safety-incidents.use-case.interface';

@Injectable()
export class ListAdminSafetyIncidentsUseCase implements IListAdminSafetyIncidentsUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,

    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,

    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
  ) {}

  async execute(
    query: AdminSafetyIncidentQueryDto,
  ): Promise<ListAdminSafetyIncidentsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const result = await this._incidentRepository.findMany({
      page,
      limit,
      type: query.type,
      status: query.status,
      severity: query.severity,
      search: query.search,
    });

    if (result.items.length === 0) {
      return {
        items: [],
        counts: result.counts,
        total: result.total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(result.total / limit)),
      };
    }

    const userIds = [
      ...new Set(
        result.items
          .flatMap((inc) => [
            inc.reporterId,
            inc.reportedUserId,
            inc.resolvedBy,
          ])
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const rideIds = [
      ...new Set(
        result.items
          .map((inc) => inc.rideId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const [users, rides] = await Promise.all([
      userIds.length > 0 ? this._userRepository.findByIds(userIds) : [],
      Promise.all(rideIds.map((id) => this._rideRepository.findById(id))),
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

    const rideMap = new Map<string, AdminSafetyRideSummary>(
      rides
        .filter((r): r is NonNullable<typeof r> => r !== null)
        .map((r) => [
          r.id,
          {
            id: r.id,
            originName: r.origin.name,
            destinationName: r.destination.name,
            departureTime: r.departureTime,
            status: r.status,
          },
        ]),
    );

    const items: AdminSafetyIncidentItem[] = result.items.map((incident) => ({
      incident,
      reporter: userMap.get(incident.reporterId) ?? null,
      reportedUser: incident.reportedUserId
        ? (userMap.get(incident.reportedUserId) ?? null)
        : null,
      resolvedByUser: incident.resolvedBy
        ? (userMap.get(incident.resolvedBy) ?? null)
        : null,
      ride: incident.rideId ? (rideMap.get(incident.rideId) ?? null) : null,
    }));

    return {
      items,
      counts: result.counts,
      total: result.total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(result.total / limit)),
    };
  }
}
