import { apiClient } from './client';
import { ActivityLogItem, PaginationMeta, Project, ProjectDetail, ProjectStatus } from '../types';

export async function createProjectApi(data: {
  workspaceId: string;
  name: string;
  description?: string | null;
  status?: ProjectStatus;
}) {
  const res = await apiClient.post<{ project: Project }>('/projects', data);
  return res.data.project;
}

export async function fetchProjectApi(projectId: string) {
  const res = await apiClient.get<{ project: ProjectDetail }>(`/projects/${projectId}`);
  return res.data.project;
}

export async function updateProjectApi(
  projectId: string,
  data: {
    name?: string;
    description?: string | null;
    status?: ProjectStatus;
  }
) {
  const res = await apiClient.patch<{ project: Project }>(`/projects/${projectId}`, data);
  return res.data.project;
}

export async function deleteProjectApi(projectId: string) {
  const res = await apiClient.delete<{ message: string }>(`/projects/${projectId}`);
  return res.data;
}

export async function fetchProjectActivityApi(projectId: string, page = 1, limit = 20) {
  const res = await apiClient.get<{
    activities: ActivityLogItem[];
    pagination: PaginationMeta;
  }>(`/projects/${projectId}/activity`, { params: { page, limit } });
  return res.data;
}
