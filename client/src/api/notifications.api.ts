import { apiClient } from './client';
import { NotificationItem } from '../types';

export async function fetchNotificationsApi() {
  const res = await apiClient.get<{ notifications: NotificationItem[]; unreadCount: number }>(
    '/notifications'
  );
  return res.data;
}

export async function markNotificationReadApi(notificationId: string) {
  const res = await apiClient.patch<{ notification: NotificationItem }>(
    `/notifications/${notificationId}/read`
  );
  return res.data.notification;
}

export async function markAllNotificationsReadApi() {
  const res = await apiClient.patch<{ message: string }>('/notifications/read-all');
  return res.data;
}
