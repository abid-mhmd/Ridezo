import type { HydratedReviewItem } from '../services/review-user-hydrator.service';

export const GET_BOOKING_REVIEWS_USE_CASE = Symbol(
  'GET_BOOKING_REVIEWS_USE_CASE',
);

export interface BookingReviewsResult {
  reviews: HydratedReviewItem[];
  myReview: HydratedReviewItem | null;
  canReview: boolean;
}

export interface IGetBookingReviewsUseCase {
  execute(
    bookingId: string,
    requesterId: string,
  ): Promise<BookingReviewsResult>;
}
