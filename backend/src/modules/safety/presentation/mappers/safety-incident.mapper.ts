import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';

export class SafetyIncidentMapper {
  static toResponse(entity: SafetyIncidentEntity) {
    return {
      id: entity.id,
      rideId: entity.rideId,
      reporterId: entity.reporterId,
      reportedUserId: entity.reportedUserId,
      type: entity.type,
      category: entity.category,
      severity: entity.severity,
      status: entity.status,
      description: entity.description,
      location: entity.location,
      safetyConfirmedAt: entity.safetyConfirmedAt
        ? entity.safetyConfirmedAt.toISOString()
        : null,
      safetyConfirmationNote: entity.safetyConfirmationNote,
      resolutionNote: entity.resolutionNote,
      resolvedBy: entity.resolvedBy,
      resolvedAt: entity.resolvedAt ? entity.resolvedAt.toISOString() : null,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }
}
