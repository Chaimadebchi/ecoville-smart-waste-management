import { apiRequest, getStoredToken } from './api';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export const getReclamations = (params = {}) => {
  const sp = new URLSearchParams();
  if (params.statut) sp.set('statut', params.statut);
  if (params.priorite) sp.set('priorite', params.priorite);
  if (params.categorie) sp.set('categorie', params.categorie);
  if (params.zoneId) sp.set('zoneId', params.zoneId);
  if (params.search) sp.set('search', params.search);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiRequest(`/reclamations${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getReclamationById = (id) =>
  apiRequest(`/reclamations/${id}`, { method: 'GET' });

export const createReclamation = async (payload, files = []) => {
  if (!files || files.length === 0) {
    return apiRequest('/reclamations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, String(value));
    }
  });
  files.forEach((file) => {
    formData.append('photos', file);
  });

  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}/reclamations`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message || `Erreur HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
};

export const fetchReclamationPhotoBlobUrl = async (reclamationId, filename) => {
  const token = getStoredToken();
  const res = await fetch(
    `${API_BASE_URL}/reclamations/${encodeURIComponent(reclamationId)}/photos/${encodeURIComponent(filename)}`,
    {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  if (!res.ok) {
    throw new Error(`Impossible de charger la photo (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};

export const updateReclamationWorkflow = (id, payload) =>
  apiRequest(`/reclamations/${id}/workflow`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
