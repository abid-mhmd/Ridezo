import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import { BookingStatus } from '../../../bookings/domain/enums/booking.enums';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import {
  RIDE_REPOSITORY,
  type IRideRepository,
} from '../../../rides/domain/repositories/ride.repository';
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
import type { TriggerSosDto } from '../dto/trigger-sos.dto';

export const TRIGGER_SOS_USE_CASE = Symbol('TRIGGER_SOS_USE_CASE');

@Injectable()
export class TriggerSosUseCase {
  constructor(
    @Inject(SAFETY_INCIDENT_REPOSITORY)
    private readonly _incidentRepository: ISafetyIncidentRepository,
    @Inject(RIDE_REPOSITORY)
    private readonly _rideRepository: IRideRepository,
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
  ) {}

  async execute(
    userId: string,
    dto: TriggerSosDto,
  ): Promise<SafetyIncidentEntity> {
    const ride = await this._rideRepository.findById(dto.rideId);
    if (!ride) {
      throw new NotFoundException('Ride not found.');
    }

    const isDriver = ride.driverId === userId;
    const bookings = await this._bookingRepository.findByRideId(dto.rideId);
    const isConfirmedPassenger = bookings.some(
      (b) =>
        b.passengerId === userId &&
        (b.status === BookingStatus.ACCEPTED ||
          b.status === BookingStatus.COMPLETED),
    );

    if (!isDriver && !isConfirmedPassenger) {
      throw new ForbiddenException(
        'Only ride participants can trigger SOS on this trip.',
      );
    }

    const location =
      typeof dto.lat === 'number' && typeof dto.lng === 'number'
        ? { lat: dto.lat, lng: dto.lng, address: dto.address ?? null }
        : ride.lastKnownLocation
          ? {
              lat: ride.lastKnownLocation.lat,
              lng: ride.lastKnownLocation.lng,
              address: dto.address ?? null,
            }
          : null;

    const incident = await this._incidentRepository.create({
      rideId: ride.id,
      reporterId: userId,
      reportedUserId: isDriver ? null : ride.driverId,
      type: SafetyIncidentType.SOS,
      category: SafetyIncidentCategory.EMERGENCY_SOS,
      severity: SafetyIncidentSeverity.CRITICAL,
      status: SafetyIncidentStatus.OPEN,
      description:
        dto.note?.trim() || 'Emergency SOS alert triggered during active trip.',
      location,
    });

    // Notify the reporter as confirmation that SOS was logged
    void this._createNotificationUseCase
      .execute({
        recipientId: userId,
        actorId: userId,
        category: NotificationCategory.SAFETY,
        type: NotificationType.SAFETY_ALERT,
        title: 'Emergency SOS Alert Logged',
        body: 'Your SOS alert has been recorded and flagged for immediate safety review.',
        metadata: {
          rideId: ride.id,
          actionUrl: `/rides/${ride.id}/active`,
        },
      })
      .catch(() => undefined);

    return incident;
  }
}
