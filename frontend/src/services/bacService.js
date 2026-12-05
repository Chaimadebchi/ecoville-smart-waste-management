import { apiRequest } from './api';

export const getBacs = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.pointCollecteId) searchParams.set('pointCollecteId', params.pointCollecteId);
  if (params.type) searchParams.set('type', params.type);
  if (params.etat) searchParams.set('etat', params.etat);
  if (params.disponible !== undefined && params.disponible !== '') {
    searchParams.set('disponible', String(params.disponible));
  }
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/bacs${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getBacById = (id) =>
  apiRequest(`/bacs/${id}`, { method: 'GET' });

export const createBac = (payload) =>
  apiRequest('/bacs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateBac = (id, payload) =>
  apiRequest(`/bacs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deleteBac = (id) =>
  apiRequest(`/bacs/${id}`, {
    method: 'DELETE',
  });
