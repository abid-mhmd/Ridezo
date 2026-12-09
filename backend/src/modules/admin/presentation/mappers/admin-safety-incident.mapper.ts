import type { AdminSafetyIncidentItem } from '../../application/interfaces/list-admin-safety-incidents.use-case.interface';
import type { AdminSafetyIncidentResponseDto } from '../dto/admin-safety-incident-response.dto';

export class AdminSafetyIncidentMapper {
  static toResponse(
    item: AdminSafetyIncidentItem,
  ): AdminSafetyIncidentResponseDto {
    const { incident, reporter, reportedUser, resolvedByUser, ride } = item;

    return {
      id: incident.id,
      rideId: incident.rideId,
      reporterId: incident.reporterId,
      reportedUserId: incident.reportedUserId,
      type: incident.type,
      category: incident.category,
      severity: incident.severity,
      status: incident.status,
      description: incident.description,
      location: incident.location,
      safetyConfirmedAt: incident.safetyConfirmedAt
        ? incident.safetyConfirmedAt.toISOString()
        : null,
      safetyConfirmationNote: incident.safetyConfirmationNote,
      resolutionNote: incident.resolutionNote,
      resolvedBy: incident.resolvedBy,
      resolvedAt: incident.resolvedAt
        ? incident.resolvedAt.toISOString()
        : null,
      createdAt: incident.createdAt.toISOString(),
      updatedAt: incident.updatedAt.toISOString(),
      reporter,
      reportedUser,
      resolvedByUser,
      ride: ride
        ? {
            id: ride.id,
            originName: ride.originName,
            destinationName: ride.destinationName,
            departureTime: ride.departureTime.toISOString(),
            status: ride.status,
          }
        : null,
    };
  }

  static toResponseList(
    items: AdminSafetyIncidentItem[],
  ): AdminSafetyIncidentResponseDto[] {
    return items.map((item) => this.toResponse(item));
  }
}
