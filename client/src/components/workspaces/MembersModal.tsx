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
            className="rounded-xl border border-app-subtle bg-app-elevated p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-app-primary">
              <UserPlus className="h-4 w-4 text-app-ai" />
              Invite Team Member
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@example.com"
                className="flex-1 rounded-lg border border-app-subtle bg-app-surface px-3 py-2 text-sm text-app-primary placeholder:text-app-muted focus:border-app-strong focus:outline-none"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as WorkspaceRole)}
                className="rounded-lg border border-app-subtle bg-app-surface px-3 py-2 text-sm text-app-primary focus:border-app-strong focus:outline-none"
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
                className="rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-all"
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
          <ul className="divide-y divide-app-subtle rounded-xl border border-app-subtle bg-app-surface">
            {members.map((member) => {
              const isOwner = workspace?.ownerId === member.userId;
              return (
                <li
                  key={member.id}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-elevated border border-app-subtle text-xs font-bold text-app-primary">
                      {member.user.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-app-primary">
                        {member.user.name}
                        {isOwner && (
                          <span className="ml-2 rounded bg-app-elevated border border-app-subtle px-1.5 py-0.5 text-[10px] font-semibold text-app-secondary">
                            OWNER
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-app-muted">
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
                          className="rounded-lg border border-app-subtle bg-app-elevated px-2.5 py-1.5 text-xs font-medium text-app-primary focus:border-app-strong focus:outline-none"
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
                          className="rounded-lg p-1.5 text-app-muted hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                          title="Remove member"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-app-elevated border border-app-subtle px-2.5 py-1 text-xs font-medium text-app-secondary">
                        <Shield className="h-3 w-3 text-app-ai" />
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
