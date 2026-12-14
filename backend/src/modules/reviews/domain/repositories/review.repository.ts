import type { ReviewEntity } from '../entities/review.entity';
import { ReviewerRole, ReviewStatus } from '../enums/review.enums';

export const REVIEW_REPOSITORY = Symbol('REVIEW_REPOSITORY');

export type CreateReviewData = Omit<
  ReviewEntity,
  | 'id'
  | 'status'
  | 'adminNote'
  | 'moderatedBy'
  | 'moderatedAt'
  | 'createdAt'
  | 'updatedAt'
>;

export interface ListUserReviewsParams {
  userId: string;
  tab: 'received' | 'given';
  page: number;
  limit: number;
  includeHidden?: boolean;
}

export interface ListAdminReviewsParams {
  page: number;
  limit: number;
  status?: ReviewStatus;
  reviewerRole?: ReviewerRole;
  rating?: number;
  search?: string;
}

export interface UserRatingStats {
  averageRating: number;
  reviewCount: number;
}

export interface AdminReviewCounts {
  total: number;
  published: number;
  hidden: number;
  averageRating: number;
}

export interface IReviewRepository {
  create(data: CreateReviewData): Promise<ReviewEntity>;
  findById(id: string): Promise<ReviewEntity | null>;
  findByBookingAndReviewer(
    bookingId: string,
    reviewerId: string,
  ): Promise<ReviewEntity | null>;
  findByBookingId(bookingId: string): Promise<ReviewEntity[]>;
  findForUser(
    params: ListUserReviewsParams,
  ): Promise<{ reviews: ReviewEntity[]; total: number }>;
  countForUser(userId: string): Promise<{ received: number; given: number }>;
  calculateUserRatingStats(userId: string): Promise<UserRatingStats>;
  findAllAdmin(
    params: ListAdminReviewsParams,
  ): Promise<{ reviews: ReviewEntity[]; total: number }>;
  getAdminCounts(): Promise<AdminReviewCounts>;
  updateStatus(
    reviewId: string,
    data: {
      status: ReviewStatus;
      adminNote: string | null;
      moderatedBy: string;
      moderatedAt: Date;
    },
  ): Promise<ReviewEntity | null>;
}
