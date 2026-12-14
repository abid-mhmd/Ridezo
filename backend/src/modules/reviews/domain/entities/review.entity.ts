import { ReviewerRole, ReviewStatus } from '../enums/review.enums';

export interface ReviewRouteSnapshot {
  originName: string;
  destinationName: string;
  departureTime: Date;
}

export interface ReviewEntity {
  id: string;
  rideId: string;
  bookingId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerRole: ReviewerRole;
  rating: number;
  comment: string;
  routeSnapshot: ReviewRouteSnapshot;
  status: ReviewStatus;
  adminNote: string | null;
  moderatedBy: string | null;
  moderatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
