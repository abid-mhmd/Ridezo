import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '../../../bookings/domain/enums/booking.enums';
import {
  BOOKING_REPOSITORY,
  type IBookingRepository,
} from '../../../bookings/domain/repositories/booking.repository';
import {
  CREATE_NOTIFICATION_USE_CASE,
  type ICreateNotificationUseCase,
} from '../../../notifications/application/interfaces/create-notification.use-case.interface';
import {
  NotificationCategory,
  NotificationType,
} from '../../../notifications/domain/enums/notificaiton.enums';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import { ReviewerRole } from '../../domain/enums/review.enums';
import {
  REVIEW_REPOSITORY,
  type IReviewRepository,
} from '../../domain/repositories/review.repository';
import type { CreateReviewDto } from '../dto/create-review.dto';
import type { ICreateReviewUseCase } from '../interfaces/create-review.use-case.interface';
import {
  ReviewUserHydrator,
  type HydratedReviewItem,
} from '../services/review-user-hydrator.service';

@Injectable()
export class CreateReviewUseCase implements ICreateReviewUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly _reviewRepository: IReviewRepository,
    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,
    @Inject(CREATE_NOTIFICATION_USE_CASE)
    private readonly _createNotificationUseCase: ICreateNotificationUseCase,
    private readonly _reviewUserHydrator: ReviewUserHydrator,
  ) {}

  async execute(
    reviewerId: string,
    dto: CreateReviewDto,
  ): Promise<HydratedReviewItem> {
    const booking = await this._bookingRepository.findById(dto.bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    const isPassenger = booking.passengerId === reviewerId;
    const isDriver = booking.driverId === reviewerId;

    if (!isPassenger && !isDriver) {
      throw new ForbiddenException(
        'Only participants of this booking can submit a review.',
      );
    }

    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestException(
        'Reviews can only be submitted after the trip is completed.',
      );
    }

    const existing = await this._reviewRepository.findByBookingAndReviewer(
      booking.id,
      reviewerId,
    );

    if (existing) {
      throw new ConflictException('You have already reviewed this trip.');
    }

    const revieweeId = isPassenger ? booking.driverId : booking.passengerId;
    const reviewerRole = isPassenger
      ? ReviewerRole.PASSENGER
      : ReviewerRole.DRIVER;

    const normalizedTags = [
      ...new Set(
        (dto.tags ?? [])
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      ),
    ].slice(0, 5);

    const review = await this._reviewRepository.create({
      bookingId: booking.id,
      rideId: booking.rideId,
      reviewerId,
      revieweeId,
      reviewerRole,
      rating: dto.rating,
      tags: normalizedTags,
      comment: dto.comment?.trim() ?? '',
      routeSnapshot: {
        originName: booking.rideSnapshot.origin.name,
        destinationName: booking.rideSnapshot.destination.name,
        departureTime: booking.rideSnapshot.departureTime,
      },
    });

    const stats =
      await this._reviewRepository.getRatingStatsForUser(revieweeId);
    await this._userRepository.updateRatingStats(
      revieweeId,
      stats.averageRating,
      stats.reviewCount,
    );

    const routeLabel = `${booking.rideSnapshot.origin.name.split(',')[0]} → ${booking.rideSnapshot.destination.name.split(',')[0]}`;

    void this._createNotificationUseCase
      .execute({
        recipientId: revieweeId,
        actorId: reviewerId,
        category: NotificationCategory.RIDE,
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title: `New ${dto.rating}-Star Review Received`,
        body: `You received a ${dto.rating}-star review for your ${routeLabel} journey.`,
        metadata: {
          rideId: booking.rideId,
          bookingId: booking.id,
          routeLabel,
          actionUrl: '/reviews',
        },
      })
      .catch(() => undefined);

    return this._reviewUserHydrator.hydrateOne(review);
  }
}
