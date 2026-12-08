import {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../enums/safety.enums';

export interface SafetyLocationSnapshot {
  lat: number;
  lng: number;
  address?: string | null;
}

export interface SafetyIncidentProps {
  id: string;
  rideId: string | null;
  reporterId: string;
  reportedUserId: string | null;
  type: SafetyIncidentType;
  category: SafetyIncidentCategory;
  severity: SafetyIncidentSeverity;
  status: SafetyIncidentStatus;
  description: string;
  location: SafetyLocationSnapshot | null;
  safetyConfirmedAt: Date | null;
  safetyConfirmationNote: string | null;
  resolutionNote: string | null;
  resolvedBy: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class SafetyIncidentEntity {
  readonly id: string;
  readonly rideId: string | null;
  readonly reporterId: string;
  readonly reportedUserId: string | null;
  readonly type: SafetyIncidentType;
  readonly category: SafetyIncidentCategory;
  readonly severity: SafetyIncidentSeverity;
  readonly status: SafetyIncidentStatus;
  readonly description: string;
  readonly location: SafetyLocationSnapshot | null;
  readonly safetyConfirmedAt: Date | null;
  readonly safetyConfirmationNote: string | null;
  readonly resolutionNote: string | null;
  readonly resolvedBy: string | null;
  readonly resolvedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: SafetyIncidentProps) {
    this.id = props.id;
    this.rideId = props.rideId;
    this.reporterId = props.reporterId;
    this.reportedUserId = props.reportedUserId;
    this.type = props.type;
    this.category = props.category;
    this.severity = props.severity;
    this.status = props.status;
    this.description = props.description;
    this.location = props.location;
    this.safetyConfirmedAt = props.safetyConfirmedAt;
    this.safetyConfirmationNote = props.safetyConfirmationNote;
    this.resolutionNote = props.resolutionNote;
    this.resolvedBy = props.resolvedBy;
    this.resolvedAt = props.resolvedAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
