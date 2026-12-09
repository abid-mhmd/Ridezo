import { API_ENDPOINTS } from '../../../../common/constants/api_endpoints';
import type {
  AdminSafetyIncident,
  AdminSafetyIncidentsListResult,
  AdminSafetyIncidentsQueryParams,
  UpdateAdminSafetyIncidentPayload,
} from '../types/admin-safety.types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

async function adminSafetyRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as
    ApiEnvelope<T> | { message?: string | string[] } | null;

  if (!response.ok) {
    const rawMsg = payload?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || 'Admin safety request failed.';
    throw new Error(msg);
  }

  return (payload as ApiEnvelope<T>).data;
}

export async function getAdminSafetyIncidents(
  accessToken: string,
  params: AdminSafetyIncidentsQueryParams = {},
): Promise<AdminSafetyIncidentsListResult> {
  const query = new URLSearchParams();
  query.set('page', String(params.page ?? 1));
  query.set('limit', String(params.limit ?? 10));

  if (params.type) query.set('type', params.type);
  if (params.status) query.set('status', params.status);
  if (params.severity) query.set('severity', params.severity);
  if (params.search?.trim()) query.set('search', params.search.trim());

  return adminSafetyRequest<AdminSafetyIncidentsListResult>(
    `${API_ENDPOINTS.ADMIN.SAFETY_INCIDENTS}?${query.toString()}`,
    accessToken,
  );
}

export async function getAdminSafetyIncidentDetails(
  accessToken: string,
  incidentId: string,
): Promise<AdminSafetyIncident> {
  return adminSafetyRequest<AdminSafetyIncident>(
    API_ENDPOINTS.ADMIN.SAFETY_INCIDENT_BY_ID(incidentId),
    accessToken,
  );
}

export async function updateAdminSafetyIncident(
  accessToken: string,
  incidentId: string,
  payload: UpdateAdminSafetyIncidentPayload,
): Promise<AdminSafetyIncident> {
  return adminSafetyRequest<AdminSafetyIncident>(
    API_ENDPOINTS.ADMIN.SAFETY_INCIDENT_BY_ID(incidentId),
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}
