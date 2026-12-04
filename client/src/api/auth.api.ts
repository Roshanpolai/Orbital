import { apiClient } from './client';
import { User } from '../types';

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export async function registerApi(data: { name: string; email: string; password: string }) {
  const res = await apiClient.post<AuthResponse>('/auth/register', data);
  return res.data;
}

export async function loginApi(data: { email: string; password: string }) {
  const res = await apiClient.post<AuthResponse>('/auth/login', data);
  return res.data;
}

export async function logoutApi() {
  await apiClient.post('/auth/logout');
}

export async function refreshSessionApi() {
  const res = await apiClient.post<AuthResponse>('/auth/refresh');
  return res.data;
}

export async function getAuthProvidersApi() {
  const res = await apiClient.get<{ googleEnabled: boolean; callbackUrl: string }>(
    '/auth/providers'
  );
  return res.data;
}

export async function getMeApi() {
  const res = await apiClient.get<{ user: User }>('/auth/me');
  return res.data.user;
}

export async function updateProfileApi(data: { name?: string; avatarUrl?: string | null }) {
  const res = await apiClient.patch<{ user: User }>('/users/me', data);
  return res.data.user;
}

export async function forgotPasswordApi(email: string) {
  const res = await apiClient.post<{ message: string; devResetToken?: string }>(
    '/auth/forgot-password',
    { email }
  );
  return res.data;
}

export async function resetPasswordApi(data: { token: string; password: string }) {
  const res = await apiClient.post<{ message: string }>('/auth/reset-password', data);
  return res.data;
}
