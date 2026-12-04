import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../api/client';
import {
  createWorkspaceApi,
  deleteWorkspaceApi,
  updateWorkspaceApi,
} from '../../api/workspaces.api';
import { useToast } from '../../context/ToastContext';
import { Workspace } from '../../types';
import { Modal } from '../common/Modal';

interface WorkspaceModalProps {
  open: boolean;
  onClose: () => void;
  workspace?: Workspace | null;
  onSaved?: (workspace: Workspace) => void;
  onDeleted?: (workspaceId: string) => void;
}

function WorkspaceForm({
  onClose,
  workspace,
  onSaved,
  onDeleted,
}: Omit<WorkspaceModalProps, 'open'>) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = Boolean(workspace);

  const [name, setName] = useState(workspace?.name || '');
  const [description, setDescription] = useState(workspace?.description || '');

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (workspace) {
        return updateWorkspaceApi(workspace.id, {
          name: name.trim(),
          description: description.trim() || null,
        });
      }
      return createWorkspaceApi({
        name: name.trim(),
        description: description.trim() || null,
      });
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      showToast('success', isEditing ? 'Workspace updated' : 'Workspace created');
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to save workspace'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteWorkspaceApi(workspace!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      showToast('success', 'Workspace deleted');
      onDeleted?.(workspace!.id);
      onClose();
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to delete workspace'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  const handleDelete = () => {
    if (!workspace) return;
    if (window.confirm(`Delete workspace "${workspace.name}" and all its projects/tasks?`)) {
      deleteMutation.mutate();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="ws-name"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Workspace name
        </label>
        <input
          id="ws-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Engineering Capstone Team"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      <div>
        <label
          htmlFor="ws-desc"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Description (optional)
        </label>
        <textarea
          id="ws-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this workspace used for?"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        {isEditing && workspace?.role === 'ADMIN' ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saveMutation.isPending ? 'Saving...' : isEditing ? 'Save changes' : 'Create'}
          </button>
        </div>
      </div>
    </form>
  );
}

export function WorkspaceModal({
  open,
  onClose,
  workspace,
  onSaved,
  onDeleted,
}: WorkspaceModalProps) {
  const isEditing = Boolean(workspace);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Workspace Settings' : 'Create Workspace'}
      subtitle={
        isEditing
          ? 'Update workspace details or remove this workspace.'
          : 'Create a shared space for your team and projects.'
      }
    >
      {open && (
        <WorkspaceForm
          key={workspace?.id || 'new-workspace'}
          onClose={onClose}
          workspace={workspace}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
      )}
    </Modal>
  );
}
