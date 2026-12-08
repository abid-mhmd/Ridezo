export enum SafetyIncidentType {
  SOS = 'sos',
  SAFETY_REPORT = 'safety_report',
}

export enum SafetyIncidentCategory {
  EMERGENCY_SOS = 'emergency_sos',
  UNSAFE_DRIVING = 'unsafe_driving',
  HARASSMENT = 'harassment',
  VEHICLE_ISSUE = 'vehicle_issue',
  OTHER = 'other',
}

export enum SafetyIncidentSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum SafetyIncidentStatus {
  OPEN = 'open',
  INVESTIGATING = 'investigating',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed',
}
