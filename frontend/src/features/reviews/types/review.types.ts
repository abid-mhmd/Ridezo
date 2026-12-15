export type ReviewStatus = 'published' | 'hidden';
export type ReviewerRole = 'passenger' | 'driver';
export type MyReviewsTab = 'received' | 'given';

export interface ReviewUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  profilePhoto: string;
}

export interface ReviewRouteSnapshot {
  originName: string;
  destinationName: string;
  departureTime: string;
}

export interface ReviewItem {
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
  reviewer: ReviewUserSummary | null;
  reviewee: ReviewUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingReviewsData {
  reviews: ReviewItem[];
  myReview: ReviewItem | null;
  canReview: boolean;
}

export interface CreateReviewPayload {
  bookingId: string;
  rating: number;
  tags?: string[];
  comment?: string;
}

export interface ReviewPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedReviewsResult {
  reviews: ReviewItem[];
  meta: ReviewPaginationMeta;
}