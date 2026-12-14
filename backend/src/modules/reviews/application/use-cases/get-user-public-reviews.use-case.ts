import { Inject, Injectable } from '@nestjs/common';
import {
  REVIEW_REPOSITORY,
  type IReviewRepository,
} from '../../domain/repositories/review.repository';
import type { ListUserReviewsQueryDto } from '../dto/list-user-reviews-query.dto';
import type { IGetUserPublicReviewsUseCase } from '../interfaces/get-user-public-reviews.use-case.interface';
import type { PaginatedReviewsResult } from '../interfaces/list-my-reviews.use-case.interface';
import { ReviewUserHydrator } from '../services/review-user-hydrator.service';

@Injectable()
export class GetUserPublicReviewsUseCase implements IGetUserPublicReviewsUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly _reviewRepository: IReviewRepository,
    private readonly _reviewUserHydrator: ReviewUserHydrator,
  ) {}

  async execute(
    userId: string,
    query: ListUserReviewsQueryDto,
  ): Promise<PaginatedReviewsResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const { reviews, total } =
      await this._reviewRepository.findPublicByReviewee({
        userId,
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
