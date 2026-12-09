import type {
  SafetyIncidentCategory,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../types/safety.types';

export const SAFETY_UI_MESSAGES = {
  SOS_SUCCESS:
    'Emergency SOS alert triggered. Your incident has been logged for urgent safety review.',
  SOS_FAILED: 'Unable to trigger SOS alert. Please try again immediately.',
  CONFIRM_SAFE_SUCCESS: 'Your safety confirmation has been recorded.',
  CONFIRM_SAFE_FAILED: 'Unable to record safety confirmation.',
  REPORT_SUCCESS:
    'Safety report submitted. Our trust & safety team will review it shortly.',
  REPORT_FAILED: 'Unable to submit safety report. Please try again.',
  LOAD_INCIDENTS_FAILED: 'Unable to load your safety incidents.',
  LOAD_DETAILS_FAILED: 'Unable to load incident details.',
  DESCRIPTION_TOO_SHORT:
    'Please provide at least 10 characters describing what happened.',
  LINK_COPIED: 'Live trip link copied to clipboard.',
} as const;

export const SAFETY_REPORT_CATEGORIES: {
  value: SafetyIncidentCategory;
  label: string;
  hint: string;
}[] = [
  {
    value: 'unsafe_driving',
    label: 'Unsafe Driving',
    hint: 'Overspeeding, reckless overtaking, or phone usage while driving',
  },
  {
    value: 'harassment',
    label: 'Harassment or Misconduct',
    hint: 'Inappropriate behavior, verbal abuse, or feeling unsafe',
  },
  {
    value: 'vehicle_issue',
    label: 'Vehicle Condition Issue',
    hint: 'Mismatched license plate, broken seatbelts, or mechanical hazard',
  },
  {
    value: 'other',
    label: 'Other Safety Concern',
    hint: 'Any other incident you want Ridezo Trust & Safety to review',
  },
];

export const SAFETY_SEVERITY_OPTIONS: {
  value: SafetyIncidentSeverity;
  label: string;
}[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const SAFETY_TYPE_LABELS: Record<SafetyIncidentType, string> = {
  sos: 'Emergency SOS',
  safety_report: 'Safety Report',
};

export const SAFETY_CATEGORY_LABELS: Record<SafetyIncidentCategory, string> = {
  emergency_sos: 'Emergency SOS',
  unsafe_driving: 'Unsafe Driving',
  harassment: 'Harassment',
  vehicle_issue: 'Vehicle Issue',
  other: 'Other',
};

export const SAFETY_STATUS_STYLES: Record<SafetyIncidentStatus, string> = {
  open: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
  investigating: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  resolved: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  dismissed: 'border-slate-500/30 bg-slate-500/15 text-slate-300',
};

export const SAFETY_SEVERITY_STYLES: Record<SafetyIncidentSeverity, string> = {
  low: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  high: 'border-orange-500/30 bg-orange-500/15 text-orange-300',
  critical: 'border-rose-500/40 bg-rose-500/20 text-rose-200',
};
