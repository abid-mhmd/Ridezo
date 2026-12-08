import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RidesModule } from '../rides/rides.module';
import { UsersModule } from '../users/users.module';
import { CONFIRM_SAFETY_USE_CASE } from './application/interfaces/confirm-safety.use-case.interface';
import { CREATE_SAFETY_REPORT_USE_CASE } from './application/interfaces/create-safety-report.use-case.interface';
import { GET_SAFETY_INCIDENT_DETAILS_USE_CASE } from './application/interfaces/get-safety-incident-details.use-case.interface';
import { LIST_MY_SAFETY_INCIDENTS_USE_CASE } from './application/interfaces/list-my-safety-incidents.use-case.interface';
import { TRIGGER_SOS_USE_CASE } from './application/interfaces/trigger-sos.use-case.interface';
import { ConfirmSafetyUseCase } from './application/use-cases/confirm-safety.use-case';
import { CreateSafetyReportUseCase } from './application/use-cases/create-safty-report.use-case';
import { GetSafetyIncidentDetailsUseCase } from './application/use-cases/get-safety-incident-details.use-case';
import { ListMySafetyIncidentsUseCase } from './application/use-cases/list-my-safety-incident.use-case';
import { TriggerSosUseCase } from './application/use-cases/trigger-sos.use-case';
import { SAFETY_INCIDENT_REPOSITORY } from './domain/repositories/safety-incident.repository';
import { MongooseSafetyIncidentRepository } from './infrastructure/persistence/mongoose/mongoose-safety-incident.repository';
import {
  SafetyIncident,
  SafetyIncidentSchema,
} from './infrastructure/persistence/mongoose/safty-incident.shema';
import { SafetyController } from './presentation/safety.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SafetyIncident.name, schema: SafetyIncidentSchema },
    ]),
    SecurityModule,
    UsersModule,
    RidesModule,
    BookingsModule,
    NotificationsModule,
  ],
  controllers: [SafetyController],
  providers: [
    {
      provide: SAFETY_INCIDENT_REPOSITORY,
      useClass: MongooseSafetyIncidentRepository,
    },
    {
      provide: TRIGGER_SOS_USE_CASE,
      useClass: TriggerSosUseCase,
    },
    {
      provide: CONFIRM_SAFETY_USE_CASE,
      useClass: ConfirmSafetyUseCase,
    },
    {
      provide: CREATE_SAFETY_REPORT_USE_CASE,
      useClass: CreateSafetyReportUseCase,
    },
    {
      provide: LIST_MY_SAFETY_INCIDENTS_USE_CASE,
      useClass: ListMySafetyIncidentsUseCase,
    },
    {
      provide: GET_SAFETY_INCIDENT_DETAILS_USE_CASE,
      useClass: GetSafetyIncidentDetailsUseCase,
    },
  ],
  exports: [SAFETY_INCIDENT_REPOSITORY],
})
export class SafetyModule {}
