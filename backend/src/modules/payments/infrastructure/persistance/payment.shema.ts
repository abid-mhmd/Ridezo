import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  PaymentGatewayProvider,
  PaymentStatus,
  RefundStatus,
} from '../../domain/enums/peymens.enums';
import type {
  PaymentRefundInfo,
  PaymentRouteSnapshot,
} from '../../domain/entities/payment.entity';

export type PaymentDocument = HydratedDocument<Payment>;

@Schema({ _id: false })
class PaymentRouteSnapshotSchemaClass {
  @Prop({ type: String, required: true, trim: true })
  originName: string;

  @Prop({ type: String, required: true, trim: true })
  destinationName: string;

  @Prop({ type: Date, required: true })
  departureTime: Date;

  @Prop({ type: Number, required: true, min: 1 })
  seatsBooked: number;
}

const PaymentRouteSnapshotSchema = SchemaFactory.createForClass(
  PaymentRouteSnapshotSchemaClass,
);

@Schema({ _id: false })
class PaymentRefundSchemaClass {
  @Prop({
    type: String,
    enum: RefundStatus,
    default: RefundStatus.NONE,
    required: true,
  })
  status: RefundStatus;

  @Prop({ type: Number, default: 0, min: 0 })
  amount: number;

  @Prop({ type: String, default: null, trim: true })
  reason: string | null;

  @Prop({ type: String, default: null, trim: true })
  gatewayRefundId: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  requestedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  requestedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  processedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  processedAt: Date | null;

  @Prop({ type: String, default: null, trim: true })
  adminNote: string | null;
}

const PaymentRefundSchema = SchemaFactory.createForClass(
  PaymentRefundSchemaClass,
);

@Schema({
  timestamps: true,
  collection: 'payments',
})
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'Booking', required: true })
  bookingId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Ride', required: true })
  rideId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  passengerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  driverId: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 0 })
  amount: number;

  @Prop({ type: String, required: true, default: 'INR', uppercase: true })
  currency: string;

  @Prop({
    type: String,
    enum: PaymentGatewayProvider,
    default: PaymentGatewayProvider.RAZORPAY,
    required: true,
  })
  provider: PaymentGatewayProvider;

  @Prop({ type: String, required: true, unique: true, trim: true })
  gatewayOrderId: string;

  @Prop({ type: String, default: null, trim: true })
  gatewayPaymentId: string | null;

  @Prop({ type: String, required: true, trim: true })
  receipt: string;

  @Prop({
    type: String,
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
    required: true,
  })
  status: PaymentStatus;

  @Prop({ type: String, default: null, trim: true })
  failureReason: string | null;

  @Prop({ type: Date, default: null })
  paidAt: Date | null;

  @Prop({ type: PaymentRouteSnapshotSchema, required: true })
  routeSnapshot: PaymentRouteSnapshot;

  @Prop({
    type: PaymentRefundSchema,
    default: () => ({
      status: RefundStatus.NONE,
      amount: 0,
      reason: null,
      gatewayRefundId: null,
      requestedBy: null,
      requestedAt: null,
      processedBy: null,
      processedAt: null,
      adminNote: null,
    }),
  })
  refund: PaymentRefundInfo;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);

PaymentSchema.index({ bookingId: 1, createdAt: -1 });
PaymentSchema.index({ passengerId: 1, createdAt: -1 });
PaymentSchema.index({ driverId: 1, createdAt: -1 });
PaymentSchema.index({ status: 1, createdAt: -1 });
PaymentSchema.index({ 'refund.status': 1, createdAt: -1 });
