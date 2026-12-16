import { apiRequest } from './api';

export const getMaintenances = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.camionId) searchParams.set('camionId', params.camionId);
  if (params.type) searchParams.set('type', params.type);
  if (params.statut) searchParams.set('statut', params.statut);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/maintenances${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getMaintenanceById = (id) =>
  apiRequest(`/maintenances/${id}`, { method: 'GET' });

export const createMaintenance = (payload) =>
  apiRequest('/maintenances', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateMaintenance = (id, payload) =>
  apiRequest(`/maintenances/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deleteMaintenance = (id) =>
  apiRequest(`/maintenances/${id}`, {
    method: 'DELETE',
  });
