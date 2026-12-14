import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SecurityModule } from '../../infrastructure/redis/security/security.module';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { CREATE_REVIEW_USE_CASE } from './application/interfaces/create-review.use-case.interface';
import { GET_BOOKING_REVIEWS_USE_CASE } from './application/interfaces/get-booking-reviews.use-case.interface';
import { GET_USER_PUBLIC_REVIEWS_USE_CASE } from './application/interfaces/get-user-public-reviews.use-case.interface';
import { LIST_MY_REVIEWS_USE_CASE } from './application/interfaces/list-my-reviews.use-case.interface';
import { ReviewUserHydrator } from './application/services/review-user-hydrator.service';
import { CreateReviewUseCase } from './application/use-cases/create-review.use-case';
import { GetBookingReviewsUseCase } from './application/use-cases/get-booking-reviews.use-case';
import { GetUserPublicReviewsUseCase } from './application/use-cases/get-user-public-reviews.use-case';
import { ListMyReviewsUseCase } from './application/use-cases/list-my-reviews.use-case';
import { REVIEW_REPOSITORY } from './domain/repositories/review.repository';
import { ReviewRepositoryImpl } from './infrastructure/persistence/review.repository.impl';
import {
  Review,
  ReviewSchema,
} from './infrastructure/persistence/persistence/review.schema';
import { ReviewsController } from './presentation/review.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Review.name,
        schema: ReviewSchema,
      },
    ]),
    BookingsModule,
    UsersModule,
    SecurityModule,
    NotificationsModule,
  ],
  controllers: [ReviewsController],
  providers: [
    ReviewUserHydrator,
    {
      provide: REVIEW_REPOSITORY,
      useClass: ReviewRepositoryImpl,
    },
    {
      provide: CREATE_REVIEW_USE_CASE,
      useClass: CreateReviewUseCase,
    },
    {
      provide: LIST_MY_REVIEWS_USE_CASE,
      useClass: ListMyReviewsUseCase,
    },
    {
      provide: GET_BOOKING_REVIEWS_USE_CASE,
      useClass: GetBookingReviewsUseCase,
    },
    {
      provide: GET_USER_PUBLIC_REVIEWS_USE_CASE,
      useClass: GetUserPublicReviewsUseCase,
    },
  ],
  exports: [REVIEW_REPOSITORY, ReviewUserHydrator],
})
export class ReviewsModule {}
