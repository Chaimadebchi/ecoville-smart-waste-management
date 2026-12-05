import { apiRequest } from './api';

export const getPointsCollecte = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.zoneId) searchParams.set('zoneId', params.zoneId);
  if (params.statut) searchParams.set('statut', params.statut);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/points-collecte${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getPointCollecteById = (id) =>
  apiRequest(`/points-collecte/${id}`, { method: 'GET' });

export const createPointCollecte = (payload) =>
  apiRequest('/points-collecte', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updatePointCollecte = (id, payload) =>
  apiRequest(`/points-collecte/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deletePointCollecte = (id) =>
  apiRequest(`/points-collecte/${id}`, {
    method: 'DELETE',
  });
