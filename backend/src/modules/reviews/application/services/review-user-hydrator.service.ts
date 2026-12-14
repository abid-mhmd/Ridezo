import { Inject, Injectable } from '@nestjs/common';
import {
  PROFILE_PHOTO_STORAGE,
  type IProfilePhotoStorage,
} from '../../../users/application/ports/profile-photo-storage';
import {
  USER_REPOSITORY,
  type IUserRepository,
} from '../../../users/domain/repositories/user.repository';
import type { ReviewEntity } from '../../domain/entities/review.entity';

export interface ReviewUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  profilePhoto: string;
}

export interface HydratedReviewItem {
  review: ReviewEntity;
  reviewer: ReviewUserSummary | null;
  reviewee: ReviewUserSummary | null;
}

@Injectable()
export class ReviewUserHydrator {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly _userRepository: IUserRepository,

    @Inject(PROFILE_PHOTO_STORAGE)
    private readonly _profilePhotoStorage: IProfilePhotoStorage,
  ) {}

  async hydrateMany(reviews: ReviewEntity[]): Promise<HydratedReviewItem[]> {
    if (reviews.length === 0) {
      return [];
    }

    const userIds = [
      ...new Set(
        reviews.flatMap((review) => [review.reviewerId, review.revieweeId]),
      ),
    ];

    const users = await this._userRepository.findByIds(userIds);
    const resolvedEntries = await Promise.all(
      users.map(async (user): Promise<[string, ReviewUserSummary]> => {
        const photoUrl = await this._resolvePhotoUrl(user.profilePhoto);
        return [
          user.id,
          {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName ?? '',
            profilePhoto: photoUrl,
          },
        ];
      }),
    );

    const userMap = new Map<string, ReviewUserSummary>(resolvedEntries);

    return reviews.map((review) => ({
      review,
      reviewer: userMap.get(review.reviewerId) ?? null,
      reviewee: userMap.get(review.revieweeId) ?? null,
    }));
  }

  async hydrateOne(review: ReviewEntity): Promise<HydratedReviewItem> {
    const [item] = await this.hydrateMany([review]);
    return item;
  }

  private async _resolvePhotoUrl(value?: string): Promise<string> {
    if (!value) {
      return '';
    }

    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }

    try {
      return await this._profilePhotoStorage.getUrl(value);
    } catch {
      return '';
    }
  }
}
