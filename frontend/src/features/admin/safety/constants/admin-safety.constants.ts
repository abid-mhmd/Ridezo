import type { SafetyIncidentStatus } from '../../../safety/types/safety.types';

export const ADMIN_SAFETY_MESSAGES = {
  LOAD_LIST_FAILED: 'Unable to load safety incidents.',
  LOAD_DETAILS_FAILED: 'Unable to load safety incident details.',
  UPDATE_SUCCESS: 'Safety incident status and resolution updated successfully.',
  UPDATE_FAILED: 'Unable to update safety incident.',
  RESOLUTION_REQUIRED_FOR_CLOSE:
    'Please add a brief resolution note before resolving or dismissing this incident.',
} as const;

export const ADMIN_SAFETY_STATUS_OPTIONS: {
  value: SafetyIncidentStatus;
  label: string;
}[] = [
  { value: 'open', label: 'Open' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
];
