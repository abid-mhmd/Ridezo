import type { ReviewerRole, ReviewStatus } from '../enums/review.enums';

export interface ReviewRouteSnapshot {
  originName: string;
  destinationName: string;
  departureTime: Date;
}

export interface ReviewEntity {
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
  routeSnapshot: ReviewRouteSnapshot;
  moderationNote: string | null;
  moderatedBy: string | null;
  moderatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
