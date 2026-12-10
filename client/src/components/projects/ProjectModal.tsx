import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../api/client';
import { createProjectApi, deleteProjectApi, updateProjectApi } from '../../api/projects.api';
import { useToast } from '../../context/ToastContext';
import { Project, ProjectStatus } from '../../types';
import { Modal } from '../common/Modal';

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  project?: Project | null;
  onCreated?: (project: Project) => void;
  onDeleted?: (projectId: string) => void;
}

function ProjectForm({
  onClose,
  workspaceId,
  project,
  onCreated,
  onDeleted,
}: Omit<ProjectModalProps, 'open'>) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = Boolean(project);

  const [name, setName] = useState(project?.name || '');
  const [description, setDescription] = useState(project?.description || '');
  const [status, setStatus] = useState<ProjectStatus>(project?.status || 'ACTIVE');

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (project) {
        return updateProjectApi(project.id, {
          name: name.trim(),
          description: description.trim() || null,
          status,
        });
      }
      return createProjectApi({
        workspaceId,
        name: name.trim(),
        description: description.trim() || null,
        status,
      });
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['workspace-projects', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['project', saved.id] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      showToast('success', isEditing ? 'Project updated' : 'Project created');
      if (!isEditing) onCreated?.(saved);
      onClose();
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to save project'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProjectApi(project!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-projects', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      showToast('success', 'Project deleted');
      onDeleted?.(project!.id);
      onClose();
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to delete project'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  const handleDelete = () => {
    if (!project) return;
    if (window.confirm(`Delete project "${project.name}" and all its tasks?`)) {
      deleteMutation.mutate();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="proj-name"
          className="block text-sm font-medium text-app-secondary"
        >
          Project name
        </label>
        <input
          id="proj-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Mobile Companion App"
          className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder:text-app-muted focus:border-app-strong focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="proj-desc"
          className="block text-sm font-medium text-app-secondary"
        >
          Description (optional)
        </label>
        <textarea
          id="proj-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief goal or scope of this project"
          className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder:text-app-muted focus:border-app-strong focus:outline-none"
        />
      </div>

      {isEditing && (
        <div>
          <label
            htmlFor="proj-status"
            className="block text-sm font-medium text-app-secondary"
          >
            Status
          </label>
          <select
            id="proj-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary focus:border-app-strong focus:outline-none"
          >
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        {isEditing ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 disabled:opacity-60"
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
            className="rounded-lg border border-app-subtle px-4 py-2 text-sm font-medium text-app-secondary hover:bg-app-elevated"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-all"
          >
            {saveMutation.isPending ? 'Saving...' : isEditing ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </div>
    </form>
  );
}

export function ProjectModal({
  open,
  onClose,
  workspaceId,
  project,
  onCreated,
  onDeleted,
}: ProjectModalProps) {
  const isEditing = Boolean(project);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Project' : 'Create Project'}
      subtitle="Organize tasks, milestones, and team collaboration inside a project."
    >
      {open && (
        <ProjectForm
          key={project?.id || 'new-project'}
          onClose={onClose}
          workspaceId={workspaceId}
          project={project}
          onCreated={onCreated}
          onDeleted={onDeleted}
        />
      )}
    </Modal>
  );
}
