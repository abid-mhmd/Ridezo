import {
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
import { ReviewStatus } from '../../domain/enums/review.enums';
import {
  REVIEW_REPOSITORY,
  type IReviewRepository,
} from '../../domain/repositories/review.repository';
import type {
  BookingReviewsResult,
  IGetBookingReviewsUseCase,
} from '../interfaces/get-booking-reviews.use-case.interface';
import { ReviewUserHydrator } from '../services/review-user-hydrator.service';

@Injectable()
export class GetBookingReviewsUseCase implements IGetBookingReviewsUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly _reviewRepository: IReviewRepository,

    @Inject(BOOKING_REPOSITORY)
    private readonly _bookingRepository: IBookingRepository,

    private readonly _reviewUserHydrator: ReviewUserHydrator,
  ) {}

  async execute(
    bookingId: string,
    requesterId: string,
  ): Promise<BookingReviewsResult> {
    const booking = await this._bookingRepository.findById(bookingId);

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (
      booking.passengerId !== requesterId &&
      booking.driverId !== requesterId
    ) {
      throw new ForbiddenException(
        'You do not have permission to view reviews for this booking.',
      );
    }

    const allReviews = await this._reviewRepository.findByBookingId(booking.id);
    const visibleReviews = allReviews.filter(
      (review) =>
        review.status === ReviewStatus.PUBLISHED ||
        review.reviewerId === requesterId,
    );

    const hydrated = await this._reviewUserHydrator.hydrateMany(visibleReviews);
    const myReview =
      hydrated.find((item) => item.review.reviewerId === requesterId) ?? null;

    return {
      reviews: hydrated,
      myReview,
      canReview: booking.status === BookingStatus.COMPLETED && !myReview,
    };
  }
}
