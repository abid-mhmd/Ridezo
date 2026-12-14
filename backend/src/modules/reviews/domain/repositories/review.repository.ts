import type {
  ReviewEntity,
  ReviewRouteSnapshot,
} from '../entities/review.entity';
import type { ReviewerRole, ReviewStatus } from '../enums/review.enums';

export const REVIEW_REPOSITORY = Symbol('REVIEW_REPOSITORY');

export interface CreateReviewData {
  bookingId: string;
  rideId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerRole: ReviewerRole;
  rating: number;
  tags: string[];
  comment: string;
  routeSnapshot: ReviewRouteSnapshot;
}

export interface ListMyReviewsQuery {
  userId: string;
  tab: 'given' | 'received';
  page: number;
  limit: number;
}

export interface ListUserPublicReviewsQuery {
  userId: string;
  page: number;
  limit: number;
}

export interface ListAdminReviewsQuery {
  page: number;
  limit: number;
  status?: ReviewStatus;
  rating?: number;
  reviewerRole?: ReviewerRole;
  search?: string;
}

export interface UpdateReviewModerationData {
  status: ReviewStatus;
  moderationNote: string | null;
  moderatedBy: string;
  moderatedAt: Date;
}

export interface UserRatingStats {
  averageRating: number;
  reviewCount: number;
}

export interface AdminReviewSummary {
  totalReviews: number;
  publishedCount: number;
  hiddenCount: number;
  averageRating: number;
  fiveStarCount: number;
  lowRatingCount: number;
}

export interface IReviewRepository {
  create(data: CreateReviewData): Promise<ReviewEntity>;
  findById(reviewId: string): Promise<ReviewEntity | null>;
  findByBookingAndReviewer(
    bookingId: string,
    reviewerId: string,
  ): Promise<ReviewEntity | null>;
  findByBookingId(bookingId: string): Promise<ReviewEntity[]>;
  findByUser(
    query: ListMyReviewsQuery,
  ): Promise<{ reviews: ReviewEntity[]; total: number }>;
  findPublicByReviewee(
    query: ListUserPublicReviewsQuery,
  ): Promise<{ reviews: ReviewEntity[]; total: number }>;
  findAll(
    query: ListAdminReviewsQuery,
  ): Promise<{ reviews: ReviewEntity[]; total: number }>;
  updateModerationStatus(
    reviewId: string,
    data: UpdateReviewModerationData,
  ): Promise<ReviewEntity | null>;
  getRatingStatsForUser(userId: string): Promise<UserRatingStats>;
  getAdminSummary(): Promise<AdminReviewSummary>;
}
