import { apiClient } from './client';
import { TaskPriority } from '../types';

export interface AiProjectSummaryResponse {
  advisoryOnly: boolean;
  provider: string;
  projectMetrics: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    overdueCount: number;
    blockedCount: number;
  };
  summary: string;
  highlights: string[];
  risks: string[];
}

export interface AiTaskDescriptionResponse {
  advisoryOnly: boolean;
  provider: string;
  description: string;
}

export interface AiPrioritizeResponse {
  advisoryOnly: boolean;
  provider: string;
  overview: string;
  recommendations: Array<{
    taskId: string;
    title: string;
    reason: string;
    suggestedOrder: number;
  }>;
}

export interface AiMeetingActionItem {
  title: string;
  description: string;
  suggestedPriority: TaskPriority;
  suggestedAssigneeName: string | null;
  suggestedDueDate: string | null;
}

export interface AiMeetingSummaryResponse {
  advisoryOnly: boolean;
  provider: string;
  summary: string;
  decisions: string[];
  actionItems: AiMeetingActionItem[];
}

export async function generateProjectSummaryApi(projectId: string) {
  const res = await apiClient.post<AiProjectSummaryResponse>('/ai/summary', { projectId });
  return res.data;
}

export async function generateTaskDescriptionApi(data: {
  projectId: string;
  title: string;
  context?: string;
}) {
  const res = await apiClient.post<AiTaskDescriptionResponse>('/ai/task-description', data);
  return res.data;
}

export async function recommendPrioritiesApi(projectId: string) {
  const res = await apiClient.post<AiPrioritizeResponse>('/ai/prioritize', { projectId });
  return res.data;
}

export async function summarizeMeetingNotesApi(data: { projectId: string; notes: string }) {
  const res = await apiClient.post<AiMeetingSummaryResponse>('/ai/meeting-summary', data);
  return res.data;
}
