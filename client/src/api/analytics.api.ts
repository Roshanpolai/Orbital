import { apiClient } from './client';
import { ProjectAnalytics } from '../types';

export async function fetchProjectAnalyticsApi(projectId: string) {
  const res = await apiClient.get<ProjectAnalytics>(`/analytics/${projectId}`);
  return res.data;
}
