import { apiRequest } from './api';

export const getTournees = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.date) searchParams.set('date', params.date);
  if (params.zoneId) searchParams.set('zoneId', params.zoneId);
  if (params.camionId) searchParams.set('camionId', params.camionId);
  if (params.agentId) searchParams.set('agentId', params.agentId);
  if (params.statut) searchParams.set('statut', params.statut);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/tournees${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getTourneeById = (id) =>
  apiRequest(`/tournees/${id}`, { method: 'GET' });

export const createTournee = (payload) =>
  apiRequest('/tournees', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateTournee = (id, payload) =>
  apiRequest(`/tournees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const deleteTournee = (id) =>
  apiRequest(`/tournees/${id}`, {
    method: 'DELETE',
  });

export const startTournee = (id) =>
  apiRequest(`/tournees/${id}/demarrer`, { method: 'PATCH' });

export const updateTourneeEtape = (tourneeId, etapeId, payload) =>
  apiRequest(`/tournees/${tourneeId}/etapes/${etapeId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const closeTournee = (id) =>
  apiRequest(`/tournees/${id}/cloturer`, { method: 'PATCH' });

export const addTourneeCorrection = (id, payload) =>
  apiRequest(`/tournees/${id}/correction`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
