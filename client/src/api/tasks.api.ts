import { apiClient } from './client';
import {
  ActivityLogItem,
  PaginationMeta,
  Task,
  TaskAttachment,
  TaskComment,
  TaskPriority,
  TaskStatus,
} from '../types';

export interface TaskFilters {
  search?: string;
  priority?: TaskPriority | '';
  assigneeId?: string;
  status?: TaskStatus | '';
  overdue?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchProjectTasksApi(projectId: string, filters: TaskFilters = {}) {
  const params: Record<string, string | number> = {
    page: filters.page ?? 1,
    limit: filters.limit ?? 100,
  };
  if (filters.search) params.search = filters.search;
  if (filters.priority) params.priority = filters.priority;
  if (filters.assigneeId) params.assigneeId = filters.assigneeId;
  if (filters.status) params.status = filters.status;
  if (filters.overdue) params.overdue = 'true';

  const res = await apiClient.get<{ tasks: Task[]; pagination: PaginationMeta }>(
    `/projects/${projectId}/tasks`,
    { params }
  );
  return res.data;
}

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description?: string | null;
  assigneeId?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  startDate?: string | null;
  dueDate?: string | null;
  blockedByTaskId?: string | null;
}

export async function createTaskApi(data: CreateTaskInput) {
  const res = await apiClient.post<{ task: Task }>('/tasks', data);
  return res.data.task;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  assigneeId?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  position?: number;
  startDate?: string | null;
  dueDate?: string | null;
  blockedByTaskId?: string | null;
}

export async function updateTaskApi(taskId: string, data: UpdateTaskInput) {
  const res = await apiClient.patch<{ task: Task }>(`/tasks/${taskId}`, data);
  return res.data.task;
}

export async function deleteTaskApi(taskId: string) {
  const res = await apiClient.delete<{ message: string }>(`/tasks/${taskId}`);
  return res.data;
}

export async function fetchTaskCommentsApi(taskId: string) {
  const res = await apiClient.get<{ comments: TaskComment[]; pagination: PaginationMeta }>(
    `/tasks/${taskId}/comments`
  );
  return res.data.comments;
}

export async function createTaskCommentApi(taskId: string, body: string) {
  const res = await apiClient.post<{ comment: TaskComment }>(`/tasks/${taskId}/comments`, { body });
  return res.data.comment;
}

export async function uploadTaskAttachmentApi(taskId: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<{ attachment: TaskAttachment; task: Task }>(
    `/tasks/${taskId}/attachments`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  );
  return res.data;
}

export async function fetchTaskActivityApi(taskId: string) {
  const res = await apiClient.get<{
    activities: ActivityLogItem[];
    pagination: PaginationMeta;
  }>(`/tasks/${taskId}/activity`);
  return res.data.activities;
}

export async function downloadTaskAttachmentApi(taskId: string, filename: string) {
  const res = await apiClient.get<Blob>(`/tasks/${taskId}/attachments/${filename}`, {
    responseType: 'blob',
  });
  return res.data;
}
