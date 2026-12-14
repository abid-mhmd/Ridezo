import { Inject, Injectable } from '@nestjs/common';
import {
  REVIEW_REPOSITORY,
  type IReviewRepository,
} from '../../domain/repositories/review.repository';
import type { ListMyReviewsQueryDto } from '../dto/list-my-reviews-query.dto';
import type {
  IListMyReviewsUseCase,
  PaginatedReviewsResult,
} from '../interfaces/list-my-reviews.use-case.interface';
import { ReviewUserHydrator } from '../services/review-user-hydrator.service';

@Injectable()
export class ListMyReviewsUseCase implements IListMyReviewsUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly _reviewRepository: IReviewRepository,

    private readonly _reviewUserHydrator: ReviewUserHydrator,
  ) {}

  async execute(
    userId: string,
    query: ListMyReviewsQueryDto,
  ): Promise<PaginatedReviewsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const { reviews, total } = await this._reviewRepository.findByUser({
      userId,
      tab: query.tab ?? 'received',
      page,
      limit,
    });

    const items = await this._reviewUserHydrator.hydrateMany(reviews);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}
