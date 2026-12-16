import { apiRequest } from './api';

export const getReleves = (params = {}) => {
  const sp = new URLSearchParams();
  if (params.bacId) sp.set('bacId', params.bacId);
  if (params.pointCollecteId) sp.set('pointCollecteId', params.pointCollecteId);
  if (params.source) sp.set('source', params.source);
  if (params.dateFrom) sp.set('dateFrom', params.dateFrom);
  if (params.dateTo) sp.set('dateTo', params.dateTo);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiRequest(`/releves${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const createManualReleve = (payload) =>
  apiRequest('/releves', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const simulateReleves = (payload = {}) =>
  apiRequest('/releves/simuler', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
