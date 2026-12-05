import { apiRequest } from './api';

export const checkHealth = () => apiRequest('/health', { method: 'GET' });

export const registerCitizen = (payload) =>
  apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const loginUser = (credentials) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const fetchCurrentUser = () =>
  apiRequest('/auth/me', {
    method: 'GET',
  });
