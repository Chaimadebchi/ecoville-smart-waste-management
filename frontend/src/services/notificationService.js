import { apiRequest } from './api';

export const getMyNotifications = (params = {}) => {
  const sp = new URLSearchParams();
  if (params.lue !== undefined && params.lue !== '') sp.set('lue', String(params.lue));
  if (params.type) sp.set('type', params.type);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiRequest(`/notifications${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

export const markNotificationRead = (id) =>
  apiRequest(`/notifications/${id}/lire`, { method: 'PATCH' });

export const markAllNotificationsRead = () =>
  apiRequest('/notifications/lire-tout', { method: 'PATCH' });
