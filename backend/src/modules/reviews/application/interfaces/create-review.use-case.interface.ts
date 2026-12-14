import type { CreateReviewDto } from '../dto/create-review.dto';
import type { HydratedReviewItem } from '../services/review-user-hydrator.service';

export const CREATE_REVIEW_USE_CASE = Symbol('CREATE_REVIEW_USE_CASE');

export interface ICreateReviewUseCase {
  execute(
    reviewerId: string,
    dto: CreateReviewDto,
  ): Promise<HydratedReviewItem>;
}
