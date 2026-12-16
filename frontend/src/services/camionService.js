import { apiRequest } from './api';

export const getCamions = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.etat) searchParams.set('etat', params.etat);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/camions${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getCamionById = (id) =>
  apiRequest(`/camions/${id}`, { method: 'GET' });

export const createCamion = (payload) =>
  apiRequest('/camions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateCamion = (id, payload) =>
  apiRequest(`/camions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deleteCamion = (id) =>
  apiRequest(`/camions/${id}`, {
    method: 'DELETE',
  });
