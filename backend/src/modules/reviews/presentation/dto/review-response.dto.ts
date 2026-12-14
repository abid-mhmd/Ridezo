import type {
  ReviewerRole,
  ReviewStatus,
} from '../../domain/enums/review.enums';

export interface ReviewUserSummaryResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  profilePhoto: string;
}

export interface ReviewRouteSnapshotResponseDto {
  originName: string;
  destinationName: string;
  departureTime: string;
}

export interface ReviewResponseDto {
  id: string;
  bookingId: string;
  rideId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerRole: ReviewerRole;
  rating: number;
  tags: string[];
  comment: string;
  status: ReviewStatus;
  routeSnapshot: ReviewRouteSnapshotResponseDto;
  reviewer: ReviewUserSummaryResponseDto | null;
  reviewee: ReviewUserSummaryResponseDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingReviewsResponseDto {
  reviews: ReviewResponseDto[];
  myReview: ReviewResponseDto | null;
  canReview: boolean;
}
