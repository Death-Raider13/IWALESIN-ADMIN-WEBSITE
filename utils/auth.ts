import { AdminUser } from '@/types';

export const setAuthToken = (token: string) => {
  localStorage.setItem('authToken', token);
};

export const getAuthToken = () => {
  return localStorage.getItem('authToken');
};

export const removeAuthToken = () => {
  localStorage.removeItem('authToken');
};

export const setAdminUser = (user: AdminUser) => {
  localStorage.setItem('adminUser', JSON.stringify(user));
};

export const getAdminUser = (): AdminUser | null => {
  const userStr = localStorage.getItem('adminUser');
  return userStr ? JSON.parse(userStr) : null;
};

export const removeAdminUser = () => {
  localStorage.removeItem('adminUser');
};

export const isAuthenticated = () => {
  return !!getAuthToken();
};
