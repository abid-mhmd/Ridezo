import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { NotificationMetadata } from '../../../domain/entities/notification.entity';
import {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationType,
} from '../../../domain/enums/notificaiton.enums';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: true, collection: 'notifications' })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  recipientId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  actorId!: Types.ObjectId | null;

  @Prop({
    type: String,
    enum: Object.values(NotificationCategory),
    required: true,
  })
  category!: NotificationCategory;

  @Prop({
    type: String,
    enum: Object.values(NotificationType),
    required: true,
  })
  type!: NotificationType;

  @Prop({ type: String, required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ type: String, required: true, trim: true, maxlength: 500 })
  body!: string;

  @Prop({ type: Object, default: {} })
  metadata!: NotificationMetadata;

  @Prop({ type: Boolean, default: false })
  isRead!: boolean;

  @Prop({ type: Date, default: null })
  readAt!: Date | null;

  @Prop({
    type: String,
    enum: Object.values(NotificationChannel),
    default: NotificationChannel.IN_APP,
  })
  channel!: NotificationChannel;

  @Prop({
    type: String,
    enum: Object.values(NotificationDeliveryStatus),
    default: NotificationDeliveryStatus.DELIVERED,
  })
  deliveryStatus!: NotificationDeliveryStatus;

  @Prop({ type: Number, default: 1, min: 1 })
  attempts!: number;

  createdAt!: Date;
  updatedAt!: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipientId: 1, category: 1, createdAt: -1 });
NotificationSchema.index({ createdAt: -1, category: 1, deliveryStatus: 1 });
