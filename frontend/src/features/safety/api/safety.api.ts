import { apiRequest } from '../../../api/http';
import { API_ENDPOINTS } from '../../../common/constants/api_endpoints';
import type { ApiResponse } from '../../../common/types/api-response.types';
import type {
  ConfirmSafetyPayload,
  CreateSafetyReportPayload,
  ListMySafetyIncidentsParams,
  PaginatedSafetyIncidentsResult,
  SafetyIncident,
  TriggerSosPayload,
} from '../types/safety.types';

export async function triggerSosAlert(
  payload: TriggerSosPayload,
): Promise<SafetyIncident> {
  const response = await apiRequest<ApiResponse<SafetyIncident>>(
    API_ENDPOINTS.SAFETY.SOS,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function confirmUserSafety(
  payload: ConfirmSafetyPayload,
): Promise<SafetyIncident> {
  const response = await apiRequest<ApiResponse<SafetyIncident>>(
    API_ENDPOINTS.SAFETY.CONFIRM_SAFE,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function createSafetyReport(
  payload: CreateSafetyReportPayload,
): Promise<SafetyIncident> {
  const response = await apiRequest<ApiResponse<SafetyIncident>>(
    API_ENDPOINTS.SAFETY.REPORTS,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function getMySafetyIncidents(
  params: ListMySafetyIncidentsParams = {},
): Promise<PaginatedSafetyIncidentsResult> {
  const query = new URLSearchParams();
  query.set('page', String(params.page ?? 1));
  query.set('limit', String(params.limit ?? 10));

  if (params.type) query.set('type', params.type);
  if (params.status) query.set('status', params.status);
  if (params.severity) query.set('severity', params.severity);
  if (params.search?.trim()) query.set('search', params.search.trim());

  const response = await apiRequest<
    ApiResponse<PaginatedSafetyIncidentsResult>
  >(`${API_ENDPOINTS.SAFETY.MY_INCIDENTS}?${query.toString()}`);

  return response.data;
}

export async function getMySafetyIncidentDetails(
  incidentId: string,
): Promise<SafetyIncident> {
  const response = await apiRequest<ApiResponse<SafetyIncident>>(
    API_ENDPOINTS.SAFETY.INCIDENT_BY_ID(incidentId),
  );
  return response.data;
}
