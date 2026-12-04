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
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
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
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      <div>
        <label
          htmlFor="proj-desc"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Description (optional)
        </label>
        <textarea
          id="proj-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief goal or scope of this project"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      {isEditing && (
        <div>
          <label
            htmlFor="proj-status"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Status
          </label>
          <select
            id="proj-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
