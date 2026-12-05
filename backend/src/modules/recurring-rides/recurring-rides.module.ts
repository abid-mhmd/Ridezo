import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { BookingsModule } from '../bookings/bookings.module';
import { RidesModule } from '../rides/rides.module';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { CANCEL_RECURRING_SUBSCRIPTION_USE_CASE } from './application/interfaces/cancel-recurring-subscription.use-case';
import { CREATE_RECURRING_RIDE_USE_CASE } from './application/interfaces/create-recurrng-ride.use-case.interface';
import { GENERATE_UPCOMING_RIDES_USE_CASE } from './application/interfaces/generate-upcoming-rides.use-case.interface';
import { GET_RECURRING_RIDE_DETAILS_USE_CASE } from './application/interfaces/get-recurring-ride-details.use-case.interface';
import { LIST_MY_RECURRING_RIDES_USE_CASE } from './application/interfaces/list-recurring-rides.use-case.interface';
import { LIST_RECURRING_SUBSCRIPTIONS_USE_CASE } from './application/interfaces/list-recurring-subscription.use-case.interface';
import { REQUEST_RECURRING_SUBSCRIPTION_USE_CASE } from './application/interfaces/request-recurring-subscription.use-case.interface';
import { RESPOND_RECURRING_SUBSCRIPTION_USE_CASE } from './application/interfaces/respond-recurring-subscription.use-case.interface';
import { UPDATE_RECURRING_RIDE_USE_CASE } from './application/interfaces/update-recurring-ride.use-case.interface';
import { UPDATE_RECURRING_STATUS_USE_CASE } from './application/interfaces/update-recurring-status.use-case.interface';
import { CancelRecurringSubscriptionUseCase } from './application/use-cases/cancel-recurring-subscription.use-case';
import { CreateRecurringRideUseCase } from './application/use-cases/create-recurring-ride.use-case';
import { GenerateUpcomingRidesUseCase } from './application/use-cases/generate-upcoming-rides.use-case';
import { GetRecurringRideDetailsUseCase } from './application/use-cases/get-recurring-ride-details.use-case';
import { ListMyRecurringRidesUseCase } from './application/use-cases/list-my-recurring-rides.use-case';
import { ListRecurringSubscriptionsUseCase } from './application/use-cases/list-recurring-subscription.use-case';
import { RequestRecurringSubscriptionUseCase } from './application/use-cases/request-recurring-subscription.use-case';
import { RespondRecurringSubscriptionUseCase } from './application/use-cases/respond-recurring-subscription.use-case';
import { UpdateRecurringRideUseCase } from './application/use-cases/update-recurring-ride.use-case';
import { UpdateRecurringStatusUseCase } from './application/use-cases/update-recurring-status.use-case';
import { RECURRING_RIDE_REPOSITORY } from './domain/repositories/recurring-ride.repository';
import { RECURRING_SUBSCRIPTION_REPOSITORY } from './domain/repositories/recurring-subscription.repository';
import { MongooseRecurringRideRepository } from './infrastructure/persistence/mongoose/mongoose-recurring-ride.repository';
import { MongooseRecurringSubscriptionRepository } from './infrastructure/persistence/mongoose/mongoose-recurring-subscription.repository';
import {
  RecurringRide,
  RecurringRideSchema,
} from './infrastructure/persistence/mongoose/recurring-ride.schema';
import {
  RecurringSubscription,
  RecurringSubscriptionSchema,
} from './infrastructure/persistence/mongoose/recurring-subscription.schema';
import { GenerateRecurringRidesJob } from './infrastructure/scheduler/generate-recurring-rides.job';
import { RecurringRidesController } from './presentation/recurring-rides.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RecurringRide.name, schema: RecurringRideSchema },
      { name: RecurringSubscription.name, schema: RecurringSubscriptionSchema },
    ]),
    RedisModule,
    SecurityModule,
    UsersModule,
    RidesModule,
    BookingsModule,
    VehiclesModule,
    NotificationsModule,
  ],
  controllers: [RecurringRidesController],
  providers: [
    {
      provide: RECURRING_RIDE_REPOSITORY,
      useClass: MongooseRecurringRideRepository,
    },
    {
      provide: RECURRING_SUBSCRIPTION_REPOSITORY,
      useClass: MongooseRecurringSubscriptionRepository,
    },
    {
      provide: GENERATE_UPCOMING_RIDES_USE_CASE,
      useClass: GenerateUpcomingRidesUseCase,
    },
    {
      provide: CREATE_RECURRING_RIDE_USE_CASE,
      useClass: CreateRecurringRideUseCase,
    },
    {
      provide: LIST_MY_RECURRING_RIDES_USE_CASE,
      useClass: ListMyRecurringRidesUseCase,
    },
    {
      provide: GET_RECURRING_RIDE_DETAILS_USE_CASE,
      useClass: GetRecurringRideDetailsUseCase,
    },
    {
      provide: UPDATE_RECURRING_RIDE_USE_CASE,
      useClass: UpdateRecurringRideUseCase,
    },
    {
      provide: UPDATE_RECURRING_STATUS_USE_CASE,
      useClass: UpdateRecurringStatusUseCase,
    },
    {
      provide: REQUEST_RECURRING_SUBSCRIPTION_USE_CASE,
      useClass: RequestRecurringSubscriptionUseCase,
    },
    {
      provide: RESPOND_RECURRING_SUBSCRIPTION_USE_CASE,
      useClass: RespondRecurringSubscriptionUseCase,
    },
    {
      provide: LIST_RECURRING_SUBSCRIPTIONS_USE_CASE,
      useClass: ListRecurringSubscriptionsUseCase,
    },
    {
      provide: CANCEL_RECURRING_SUBSCRIPTION_USE_CASE,
      useClass: CancelRecurringSubscriptionUseCase,
    },
    GenerateRecurringRidesJob,
  ],
  exports: [
    RECURRING_RIDE_REPOSITORY,
    GET_RECURRING_RIDE_DETAILS_USE_CASE,
    GENERATE_UPCOMING_RIDES_USE_CASE,
  ],
})
export class RecurringRidesModule {}
