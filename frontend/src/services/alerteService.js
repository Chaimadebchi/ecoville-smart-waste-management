import { apiRequest } from './api';

export const getAlertParams = () =>
  apiRequest('/alertes/parametres', { method: 'GET' });

export const upsertAlertParam = (typeBac, payload) =>
  apiRequest(`/alertes/parametres/${encodeURIComponent(typeBac)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const getAlertes = (params = {}) => {
  const sp = new URLSearchParams();
  if (params.statut) sp.set('statut', params.statut);
  if (params.niveau) sp.set('niveau', params.niveau);
  if (params.type) sp.set('type', params.type);
  if (params.bacId) sp.set('bacId', params.bacId);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiRequest(`/alertes${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const updateAlerteStatut = (id, payload) =>
  apiRequest(`/alertes/${id}/statut`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
