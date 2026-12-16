import { apiRequest, getStoredToken } from './api';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export const getOperationalReport = (params = {}) => {
  const sp = new URLSearchParams();
  if (params.dateFrom) sp.set('dateFrom', params.dateFrom);
  if (params.dateTo) sp.set('dateTo', params.dateTo);
  if (params.zoneId) sp.set('zoneId', params.zoneId);
  const qs = sp.toString();
  return apiRequest(`/rapports/operationnel${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const downloadToursCsv = async (params = {}) => {
  const sp = new URLSearchParams();
  if (params.dateFrom) sp.set('dateFrom', params.dateFrom);
  if (params.dateTo) sp.set('dateTo', params.dateTo);
  if (params.zoneId) sp.set('zoneId', params.zoneId);
  const qs = sp.toString();
  const token = getStoredToken();

  const res = await fetch(`${API_BASE_URL}/rapports/tournees/export-csv${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    throw new Error(`Erreur lors de l'export CSV (HTTP ${res.status})`);
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ecoville-rapport-tournees-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
