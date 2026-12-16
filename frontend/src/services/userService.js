import { apiRequest, getStoredToken } from './api';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export const getUsers = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.role) searchParams.set('role', params.role);
  if (params.statut) searchParams.set('statut', params.statut);
  if (params.search) searchParams.set('search', params.search);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return apiRequest(`/users${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const getUserById = (id) =>
  apiRequest(`/users/${id}`, { method: 'GET' });

export const createInternalUser = (payload) =>
  apiRequest('/users/internal', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateUser = (id, payload) =>
  apiRequest(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const updateUserStatus = (id, statut) =>
  apiRequest(`/users/${id}/statut`, {
    method: 'PATCH',
    body: JSON.stringify({ statut }),
  });

export const updateUserRole = (id, role) =>
  apiRequest(`/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });

export const getMyProfile = () =>
  apiRequest('/users/me', { method: 'GET' });

export const updateMyProfile = (payload) =>
  apiRequest('/users/me', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const changeMyPassword = (payload) =>
  apiRequest('/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const uploadMyAvatar = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const token = getStoredToken();
  const res = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || `Erreur HTTP ${res.status}`);
  }
  return data;
};

export const deleteMyAvatar = () =>
  apiRequest('/users/me/avatar', { method: 'DELETE' });

export const fetchMyAvatarBlobUrl = async () => {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE_URL}/users/me/avatar`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) return null;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};
