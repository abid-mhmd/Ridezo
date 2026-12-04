import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { ConversationStatus } from '../../../domain/enums/chat.enums';

export type ConversationDocument = HydratedDocument<Conversation>;

@Schema({ timestamps: true, collection: 'conversations' })
export class Conversation {
  @Prop({ type: Types.ObjectId, ref: 'Ride', required: true })
  rideId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  driverId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  passengerId!: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'User', required: true })
  participants!: Types.ObjectId[];

  @Prop({
    type: String,
    enum: Object.values(ConversationStatus),
    default: ConversationStatus.ACTIVE,
  })
  status!: ConversationStatus;

  @Prop({ type: String, default: null, trim: true, maxlength: 500 })
  lastMessageText!: string | null;

  @Prop({ type: Date, default: null })
  lastMessageAt!: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  lastMessageSenderId!: Types.ObjectId | null;

  @Prop({ type: Map, of: Number, default: {} })
  unreadCounts!: Map<string, number>;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index(
  { rideId: 1, driverId: 1, passengerId: 1 },
  { unique: true },
);
ConversationSchema.index({ participants: 1, lastMessageAt: -1, updatedAt: -1 });
