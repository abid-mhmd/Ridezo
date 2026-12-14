import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { BaseMongooseRepository } from '../../../../infrastructure/persistence/mongoose/base-mongoose.repository';
import type { ReviewEntity } from '../../domain/entities/review.entity';
import { ReviewStatus } from '../../domain/enums/review.enums';
import type {
  AdminReviewSummary,
  CreateReviewData,
  IReviewRepository,
  ListAdminReviewsQuery,
  ListMyReviewsQuery,
  ListUserPublicReviewsQuery,
  UpdateReviewModerationData,
  UserRatingStats,
} from '../../domain/repositories/review.repository';
import { Review, type ReviewDocument } from './persistence/review.schema';

@Injectable()
export class ReviewRepositoryImpl
  extends BaseMongooseRepository<Review>
  implements IReviewRepository
{
  constructor(
    @InjectModel(Review.name)
    model: Model<Review>,
  ) {
    super(model);
  }

  async create(data: CreateReviewData): Promise<ReviewEntity> {
    const doc = await this.createDocument({
      bookingId: new Types.ObjectId(data.bookingId),
      rideId: new Types.ObjectId(data.rideId),
      reviewerId: new Types.ObjectId(data.reviewerId),
      revieweeId: new Types.ObjectId(data.revieweeId),
      reviewerRole: data.reviewerRole,
      rating: data.rating,
      tags: data.tags,
      comment: data.comment,
      status: ReviewStatus.PUBLISHED,
      routeSnapshot: data.routeSnapshot,
      moderationNote: null,
      moderatedBy: null,
      moderatedAt: null,
    });

    return this._toEntity(doc);
  }

  async findById(reviewId: string): Promise<ReviewEntity | null> {
    if (!Types.ObjectId.isValid(reviewId)) {
      return null;
    }
    const doc = await this.findDocumentById(reviewId);
    return doc ? this._toEntity(doc) : null;
  }

  async findByBookingAndReviewer(
    bookingId: string,
    reviewerId: string,
  ): Promise<ReviewEntity | null> {
    if (
      !Types.ObjectId.isValid(bookingId) ||
      !Types.ObjectId.isValid(reviewerId)
    ) {
      return null;
    }
    const doc = await this.model
      .findOne({
        bookingId: new Types.ObjectId(bookingId),
        reviewerId: new Types.ObjectId(reviewerId),
      })
      .exec();

    return doc ? this._toEntity(doc) : null;
  }

  async findByBookingId(bookingId: string): Promise<ReviewEntity[]> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return [];
    }

    const docs = await this.model
      .find({ bookingId: new Types.ObjectId() })
      .sort({ createdAt: -1 })
      .exec();

    return docs.map((doc) => this._toEntity(doc));
  }

  async findByUser(
    query: ListMyReviewsQuery,
  ): Promise<{ reviews: ReviewEntity[]; total: number }> {
    if (!Types.ObjectId.isValid(query.userId)) {
      return { reviews: [], total: 0 };
    }

    const filter: Record<string, unknown> =
      query.tab === 'given'
        ? { reviewerId: new Types.ObjectId(query.userId) }
        : {
            revieweeId: new Types.ObjectId(query.userId),
            status: ReviewStatus.PUBLISHED,
          };

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      reviews: docs.map((doc) => this._toEntity(doc)),
      total,
    };
  }

  async findPublicByReviewee(
    query: ListUserPublicReviewsQuery,
  ): Promise<{ reviews: ReviewEntity[]; total: number }> {
    if (!Types.ObjectId.isValid(query.userId)) {
      return { reviews: [], total: 0 };
    }

    const filter: Record<string, unknown> = {
      revieweeId: new Types.ObjectId(query.userId),
      status: ReviewStatus.PUBLISHED,
    };

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      reviews: docs.map((doc) => this._toEntity(doc)),
      total,
    };
  }

  async findAll(
    query: ListAdminReviewsQuery,
  ): Promise<{ reviews: ReviewEntity[]; total: number }> {
    const filter: Record<string, unknown> = {};

    if (query.status) {
      filter.status = query.status;
    }

    if (query.rating) {
      filter.rating = query.rating;
    }

    if (query.reviewerRole) {
      filter.reviewerRole = query.reviewerRole;
    }

    if (query.search?.trim()) {
      const escaped = query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      filter.$or = [
        { comment: regex },
        { tags: regex },
        { 'routeSnapshot.originName': regex },
        { 'routeSnapshot.destinationName': regex },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      reviews: docs.map((doc) => this._toEntity(doc)),
      total,
    };
  }

  async updateModerationStatus(
    reviewId: string,
    data: UpdateReviewModerationData,
  ): Promise<ReviewEntity | null> {
    if (!Types.ObjectId.isValid(reviewId)) {
      return null;
    }

    const updated = await this.model
      .findByIdAndUpdate(
        new Types.ObjectId(reviewId),
        {
          $set: {
            status: data.status,
            moderationNote: data.moderationNote,
            moderatedBy: Types.ObjectId.isValid(data.moderatedBy)
              ? new Types.ObjectId(data.moderatedBy)
              : null,
            moderatedAt: data.moderatedAt,
          },
        },
        { new: true, runValidators: true },
      )
      .exec();

    return updated ? this._toEntity(updated) : null;
  }

  async getRatingStatsForUser(userId: string): Promise<UserRatingStats> {
    if (!Types.ObjectId.isValid(userId)) {
      return { averageRating: 0, reviewCount: 0 };
    }

    const result = await this.model
      .aggregate<{ averageRating: number; reviewCount: number }>([
        {
          $match: {
            revieweeId: new Types.ObjectId(userId),
            status: ReviewStatus.PUBLISHED,
          },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            reviewCount: { $sum: 1 },
          },
        },
      ])
      .exec();

    if (result.length === 0) {
      return { averageRating: 0, reviewCount: 0 };
    }

    return {
      averageRating: Math.round(result[0].averageRating * 10) / 10,
      reviewCount: result[0].reviewCount,
    };
  }

  async getAdminSummary(): Promise<AdminReviewSummary> {
    const result = await this.model
      .aggregate<{
        totalReviews: number;
        publishedCount: number;
        hiddenCount: number;
        publishedRatingSum: number;
        fiveStarCount: number;
        lowRatingCount: number;
      }>([
        {
          $group: {
            _id: null,
            totalReviews: { $sum: 1 },
            publishedCount: {
              $sum: {
                $cond: [{ $eq: ['$status', ReviewStatus.PUBLISHED] }, 1, 0],
              },
            },
            hiddenCount: {
              $sum: {
                $cond: [{ $eq: ['$status', ReviewStatus.HIDDEN] }, 1, 0],
              },
            },
            publishedRatingSum: {
              $sum: {
                $cond: [
                  { $eq: ['$status', ReviewStatus.PUBLISHED] },
                  '$rating',
                  0,
                ],
              },
            },
            fiveStarCount: {
              $sum: {
                $cond: [{ $eq: ['$rating', 5] }, 1, 0],
              },
            },
            lowRatingCount: {
              $sum: {
                $cond: [{ $lte: ['$rating', 2] }, 1, 0],
              },
            },
          },
        },
      ])
      .exec();

    if (result.length === 0) {
      return {
        totalReviews: 0,
        publishedCount: 0,
        hiddenCount: 0,
        averageRating: 0,
        fiveStarCount: 0,
        lowRatingCount: 0,
      };
    }

    const row = result[0];
    const averageRating =
      row.publishedCount > 0
        ? Math.round((row.publishedRatingSum / row.publishedCount) * 10) / 10
        : 0;

    return {
      totalReviews: row.totalReviews,
      publishedCount: row.publishedCount,
      hiddenCount: row.hiddenCount,
      averageRating,
      fiveStarCount: row.fiveStarCount,
      lowRatingCount: row.lowRatingCount,
    };
  }

  private _toEntity(doc: ReviewDocument): ReviewEntity {
    return {
      id: doc._id.toString(),
      bookingId: doc.bookingId.toString(),
      rideId: doc.rideId.toString(),
      reviewerId: doc.reviewerId.toString(),
      revieweeId: doc.revieweeId.toString(),
      reviewerRole: doc.reviewerRole,
      rating: doc.rating,
      tags: doc.tags ?? [],
      comment: doc.comment ?? '',
      status: doc.status,
      routeSnapshot: {
        originName: doc.routeSnapshot.originName,
        destinationName: doc.routeSnapshot.destinationName,
        departureTime: doc.routeSnapshot.departureTime,
      },
      moderationNote: doc.moderationNote ?? null,
      moderatedBy: doc.moderatedBy ? doc.moderatedBy.toString() : null,
      moderatedAt: doc.moderatedAt ?? null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
