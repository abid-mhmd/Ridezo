import type { PaginationMeta } from '../../../../common/interfaces/api-responce.interface';
import type { ListMyReviewsQueryDto } from '../dto/list-my-reviews-query.dto';
import type { HydratedReviewItem } from '../services/review-user-hydrator.service';

export const LIST_MY_REVIEWS_USE_CASE = Symbol('LIST_MY_REVIEWS_USE_CASE');

export interface PaginatedReviewsResult {
  items: HydratedReviewItem[];
  pagination: PaginationMeta;
}

export interface IListMyReviewsUseCase {
  execute(
    userId: string,
    query: ListMyReviewsQueryDto,
  ): Promise<PaginatedReviewsResult>;
}
