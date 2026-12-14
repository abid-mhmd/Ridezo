import type { BookingReviewsResult } from '../../application/interfaces/get-booking-reviews.use-case.interface';
import type { HydratedReviewItem } from '../../application/services/review-user-hydrator.service';
import type {
  BookingReviewsResponseDto,
  ReviewResponseDto,
} from '../dto/review-response.dto';

export class ReviewMapper {
  static toResponse(item: HydratedReviewItem): ReviewResponseDto {
    const { review, reviewer, reviewee } = item;

    return {
      id: review.id,
      bookingId: review.bookingId,
      rideId: review.rideId,
      reviewerId: review.reviewerId,
      revieweeId: review.revieweeId,
      reviewerRole: review.reviewerRole,
      rating: review.rating,
      tags: review.tags,
      comment: review.comment,
      status: review.status,
      routeSnapshot: {
        originName: review.routeSnapshot.originName,
        destinationName: review.routeSnapshot.destinationName,
        departureTime: review.routeSnapshot.departureTime.toISOString(),
      },
      reviewer,
      reviewee,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
    };
  }

  static toResponseList(items: HydratedReviewItem[]): ReviewResponseDto[] {
    return items.map((item) => this.toResponse(item));
  }

  static toBookingReviewsResponse(
    result: BookingReviewsResult,
  ): BookingReviewsResponseDto {
    return {
      reviews: this.toResponseList(result.reviews),
      myReview: result.myReview ? this.toResponse(result.myReview) : null,
      canReview: result.canReview,
    };
  }
}
