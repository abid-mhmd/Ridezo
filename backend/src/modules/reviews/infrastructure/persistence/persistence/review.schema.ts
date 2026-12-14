import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { ReviewerRole, ReviewStatus } from '../../../domain/enums/review.enums';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ _id: false })
class ReviewRouteSnapshotSchema {
  @Prop({ required: true, trim: true })
  originName!: string;

  @Prop({ required: true, trim: true })
  destinationName!: string;

  @Prop({ required: true })
  departureTime!: Date;
}

@Schema({ timestamps: true, collection: 'reviews' })
export class Review {
  @Prop({ type: Types.ObjectId, ref: 'Booking', required: true, index: true })
  bookingId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Ride', required: true, index: true })
  rideId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  reviewerId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  revieweeId!: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(ReviewerRole),
    required: true,
  })
  reviewerRole!: ReviewerRole;

  @Prop({ required: true, min: 1, max: 5 })
  rating!: number;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ type: String, trim: true, maxlength: 600, default: '' })
  comment!: string;

  @Prop({
    type: String,
    enum: Object.values(ReviewStatus),
    default: ReviewStatus.PUBLISHED,
    index: true,
  })
  status!: ReviewStatus;

  @Prop({ type: ReviewRouteSnapshotSchema, required: true })
  routeSnapshot!: ReviewRouteSnapshotSchema;

  @Prop({ type: String, trim: true, maxlength: 500, default: null })
  moderationNote!: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  moderatedBy!: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  moderatedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);

// One review per reviewer per booking (allows bidirectional passenger <-> driver reviews)
ReviewSchema.index({ bookingId: 1, reviewerId: 1 }, { unique: true });
ReviewSchema.index({ revieweeId: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ reviewerId: 1, createdAt: -1 });
