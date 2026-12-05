import { apiRequest } from './api';

export const getZones = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.actif !== undefined && params.actif !== '') {
    searchParams.set('actif', String(params.actif));
  }
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/zones${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const createZone = (payload) =>
  apiRequest('/zones', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateZone = (id, payload) =>
  apiRequest(`/zones/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deleteZone = (id) =>
  apiRequest(`/zones/${id}`, {
    method: 'DELETE',
  });
