import type { ListUserReviewsQueryDto } from '../dto/list-user-reviews-query.dto';
import type { PaginatedReviewsResult } from './list-my-reviews.use-case.interface';

export const GET_USER_PUBLIC_REVIEWS_USE_CASE = Symbol(
  'GET_USER_PUBLIC_REVIEWS_USE_CASE',
);

export interface IGetUserPublicReviewsUseCase {
  execute(
    userId: string,
    query: ListUserReviewsQueryDto,
  ): Promise<PaginatedReviewsResult>;
}
