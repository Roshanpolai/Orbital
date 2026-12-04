import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, Trash2, UserPlus } from 'lucide-react';
import { getErrorMessage } from '../../api/client';
import {
  fetchWorkspaceMembersApi,
  inviteMemberApi,
  removeMemberApi,
  updateMemberRoleApi,
} from '../../api/workspaces.api';
import { useToast } from '../../context/ToastContext';
import { Workspace, WorkspaceRole } from '../../types';
import { Modal } from '../common/Modal';
import { Skeleton } from '../common/Skeleton';

interface MembersModalProps {
  open: boolean;
  onClose: () => void;
  workspace: Workspace | null;
}

const ROLE_OPTIONS: { value: WorkspaceRole; label: string }[] = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'PROJECT_MANAGER', label: 'Project Manager' },
  { value: 'DEVELOPER', label: 'Developer' },
  { value: 'VIEWER', label: 'Viewer' },
];

export function MembersModal({ open, onClose, workspace }: MembersModalProps) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WorkspaceRole>('DEVELOPER');

  const isAdmin = workspace?.role === 'ADMIN';

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['workspace-members', workspace?.id],
    queryFn: () => fetchWorkspaceMembersApi(workspace!.id),
    enabled: open && Boolean(workspace?.id),
  });

  const inviteMutation = useMutation({
    mutationFn: () => inviteMemberApi(workspace!.id, { email: email.trim(), role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members', workspace?.id] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setEmail('');
      setRole('DEVELOPER');
      showToast('success', 'Member added to workspace');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to invite member'));
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, nextRole }: { userId: string; nextRole: WorkspaceRole }) =>
      updateMemberRoleApi(workspace!.id, userId, nextRole),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members', workspace?.id] });
      showToast('success', 'Member role updated');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to update member role'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => removeMemberApi(workspace!.id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members', workspace?.id] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      showToast('success', 'Member removed from workspace');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to remove member'));
    },
  });

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    inviteMutation.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Team Members — ${workspace?.name || ''}`}
      subtitle={
        isAdmin
          ? 'Invite registered users by email, adjust roles, or remove members.'
          : `You have ${workspace?.role || 'VIEWER'} access. Only Admins can manage members.`
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Invite Form: strictly hidden for non-ADMIN roles */}
        {isAdmin && (
          <form
            onSubmit={handleInvite}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
              <UserPlus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Invite Team Member
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@example.com"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as WorkspaceRole)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={inviteMutation.isPending}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {inviteMutation.isPending ? 'Inviting...' : 'Invite'}
              </button>
            </div>
          </form>
        )}

        {/* Members List */}
        {isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-900">
            {members.map((member) => {
              const isOwner = workspace?.ownerId === member.userId;
              return (
                <li
                  key={member.id}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {member.user.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {member.user.name}
                        {isOwner && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            OWNER
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {member.user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isAdmin && !isOwner ? (
                      <>
                        <select
                          aria-label={`Role for ${member.user.name}`}
                          value={member.role}
                          disabled={updateRoleMutation.isPending}
                          onChange={(e) =>
                            updateRoleMutation.mutate({
                              userId: member.userId,
                              nextRole: e.target.value as WorkspaceRole,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove ${member.user.name} from this workspace?`)) {
                              removeMutation.mutate(member.userId);
                            }
                          }}
                          disabled={removeMutation.isPending}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          title="Remove member"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Shield className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                        {member.role}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
