import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

import {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../../domain/enums/safety.enums';

@Schema({ _id: false })
class SafetyLocationSubSchema {
  @Prop({ type: Number, required: true })
  lat!: number;

  @Prop({ type: Number, required: true })
  lng!: number;

  @Prop({ type: String, default: null })
  address?: string | null;
}

@Schema({ timestamps: true, collection: 'safety_incidents' })
export class SafetyIncident {
  @Prop({ type: Types.ObjectId, ref: 'Ride', default: null, index: true })
  rideId?: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  reporterId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reportedUserId?: Types.ObjectId | null;

  @Prop({
    type: String,
    enum: Object.values(SafetyIncidentType),
    required: true,
    index: true,
  })
  type!: SafetyIncidentType;

  @Prop({
    type: String,
    enum: Object.values(SafetyIncidentCategory),
    required: true,
  })
  category!: SafetyIncidentCategory;

  @Prop({
    type: String,
    enum: Object.values(SafetyIncidentSeverity),
    required: true,
    index: true,
  })
  severity!: SafetyIncidentSeverity;

  @Prop({
    type: String,
    enum: Object.values(SafetyIncidentStatus),
    default: SafetyIncidentStatus.OPEN,
    index: true,
  })
  status!: SafetyIncidentStatus;

  @Prop({ type: String, required: true, trim: true })
  description!: string;

  @Prop({ type: SafetyLocationSubSchema, default: null })
  location?: SafetyLocationSubSchema | null;

  @Prop({ type: Date, default: null })
  safetyConfirmedAt?: Date | null;

  @Prop({ type: String, default: null, trim: true })
  safetyConfirmationNote?: string | null;

  @Prop({ type: String, default: null, trim: true })
  resolutionNote?: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  resolvedBy?: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  resolvedAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export type SafetyIncidentDocument = HydratedDocument<SafetyIncident>;
export const SafetyIncidentSchema =
  SchemaFactory.createForClass(SafetyIncident);

SafetyIncidentSchema.index({ createdAt: -1 });
SafetyIncidentSchema.index({ reporterId: 1, createdAt: -1 });
SafetyIncidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
