import { apiClient } from './client';
import { Project, Workspace, WorkspaceMember, WorkspaceRole } from '../types';

export async function fetchWorkspacesApi() {
  const res = await apiClient.get<{ workspaces: Workspace[] }>('/workspaces');
  return res.data.workspaces;
}

export async function createWorkspaceApi(data: { name: string; description?: string | null }) {
  const res = await apiClient.post<{ workspace: Workspace }>('/workspaces', data);
  return res.data.workspace;
}

export async function updateWorkspaceApi(
  workspaceId: string,
  data: { name?: string; description?: string | null }
) {
  const res = await apiClient.patch<{ workspace: Workspace }>(`/workspaces/${workspaceId}`, data);
  return res.data.workspace;
}

export async function deleteWorkspaceApi(workspaceId: string) {
  const res = await apiClient.delete<{ message: string }>(`/workspaces/${workspaceId}`);
  return res.data;
}

export async function fetchWorkspaceMembersApi(workspaceId: string) {
  const res = await apiClient.get<{ members: WorkspaceMember[] }>(
    `/workspaces/${workspaceId}/members`
  );
  return res.data.members;
}

export async function inviteMemberApi(
  workspaceId: string,
  data: { email: string; role: WorkspaceRole }
) {
  const res = await apiClient.post<{ member: WorkspaceMember }>(
    `/workspaces/${workspaceId}/invite`,
    data
  );
  return res.data.member;
}

export async function updateMemberRoleApi(
  workspaceId: string,
  userId: string,
  role: WorkspaceRole
) {
  const res = await apiClient.patch<{ member: WorkspaceMember }>(
    `/workspaces/${workspaceId}/members/${userId}`,
    { role }
  );
  return res.data.member;
}

export async function removeMemberApi(workspaceId: string, userId: string) {
  const res = await apiClient.delete<{ message: string }>(
    `/workspaces/${workspaceId}/members/${userId}`
  );
  return res.data;
}

export async function fetchWorkspaceProjectsApi(workspaceId: string) {
  const res = await apiClient.get<{ projects: Project[] }>(`/workspaces/${workspaceId}/projects`);
  return res.data.projects;
}
