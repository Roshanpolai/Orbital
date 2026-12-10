import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ExternalLink,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { generateTaskDescriptionApi } from '../../api/ai.api';
import { getErrorMessage } from '../../api/client';
import {
  createTaskApi,
  createTaskCommentApi,
  deleteTaskApi,
  downloadTaskAttachmentApi,
  fetchTaskActivityApi,
  fetchTaskCommentsApi,
  updateTaskApi,
  uploadTaskAttachmentApi,
} from '../../api/tasks.api';
import { useToast } from '../../context/ToastContext';
import {
  Task,
  TaskAttachment,
  TaskPriority,
  TaskStatus,
  WorkspaceMember,
  WorkspaceRole,
} from '../../types';
import { Modal } from '../common/Modal';
import { Skeleton } from '../common/Skeleton';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  task: Task | null;
  defaultStatus?: TaskStatus;
  members: WorkspaceMember[];
  allProjectTasks: Task[];
  userRole: WorkspaceRole;
  currentUserId: string;
}

type ModalTab = 'details' | 'comments' | 'activity';

function toDateInputValue(isoString: string | null): string {
  if (!isoString) return '';
  return isoString.slice(0, 10);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function TaskModalBody({
  onClose,
  projectId,
  task,
  defaultStatus = 'TODO',
  members,
  allProjectTasks,
  userRole,
  currentUserId,
}: Omit<TaskModalProps, 'open'>) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = Boolean(task);

  const isManager = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';
  const isContributor = isManager || userRole === 'DEVELOPER';
  const isAssignedDev =
    userRole === 'DEVELOPER' && Boolean(task && task.assigneeId === currentUserId);
  const canSave = isEditing ? isManager || isAssignedDev : isManager;
  const canChangeAssignee = isManager;
  const canDelete = isEditing && isManager;

  const [activeTab, setActiveTab] = useState<ModalTab>('details');
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState<TaskStatus>(task?.status || defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>(task?.priority || 'MEDIUM');
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId || '');
  const [startDate, setStartDate] = useState(toDateInputValue(task?.startDate ?? null));
  const [dueDate, setDueDate] = useState(toDateInputValue(task?.dueDate ?? null));
  const [blockedByTaskId, setBlockedByTaskId] = useState(task?.blockedByTaskId || '');
  const [commentBody, setCommentBody] = useState('');
  const [localAttachments, setLocalAttachments] = useState<TaskAttachment[]>(
    Array.isArray(task?.attachments) ? task.attachments : []
  );

  const { data: comments = [], isLoading: isLoadingComments } = useQuery({
    queryKey: ['task-comments', task?.id],
    queryFn: () => fetchTaskCommentsApi(task!.id),
    enabled: Boolean(task?.id) && activeTab === 'comments',
  });

  const { data: activities = [], isLoading: isLoadingActivity } = useQuery({
    queryKey: ['task-activity', task?.id],
    queryFn: () => fetchTaskActivityApi(task!.id),
    enabled: Boolean(task?.id) && activeTab === 'activity',
  });

  const invalidateTaskQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project-analytics', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project-activity', projectId] });
    queryClient.invalidateQueries({ queryKey: ['workspace-projects'] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (task) {
        return updateTaskApi(task.id, {
          title: title.trim(),
          description: description.trim() || null,
          status,
          priority,
          ...(canChangeAssignee ? { assigneeId: assigneeId || null } : {}),
          startDate: startDate || null,
          dueDate: dueDate || null,
          blockedByTaskId: blockedByTaskId || null,
        });
      }
      return createTaskApi({
        projectId,
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        assigneeId: assigneeId || null,
        startDate: startDate || null,
        dueDate: dueDate || null,
        blockedByTaskId: blockedByTaskId || null,
      });
    },
    onSuccess: () => {
      invalidateTaskQueries();
      showToast('success', isEditing ? 'Task updated' : 'Task created');
      onClose();
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to save task'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTaskApi(task!.id),
    onSuccess: () => {
      invalidateTaskQueries();
      showToast('success', 'Task deleted');
      onClose();
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to delete task'));
    },
  });

  const commentMutation = useMutation({
    mutationFn: (body: string) => createTaskCommentApi(task!.id, body),
    onSuccess: () => {
      setCommentBody('');
      queryClient.invalidateQueries({ queryKey: ['task-comments', task!.id] });
      queryClient.invalidateQueries({ queryKey: ['task-activity', task!.id] });
      invalidateTaskQueries();
      showToast('success', 'Comment added');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to add comment'));
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadTaskAttachmentApi(task!.id, file),
    onSuccess: (data) => {
      setLocalAttachments((prev) => [...prev, data.attachment]);
      queryClient.invalidateQueries({ queryKey: ['task-activity', task!.id] });
      invalidateTaskQueries();
      showToast('success', 'File attached to task');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to upload attachment'));
    },
  });

  const aiDescriptionMutation = useMutation({
    mutationFn: () =>
      generateTaskDescriptionApi({
        projectId,
        title: title.trim(),
        context: description.trim() || undefined,
      }),
    onSuccess: (data) => {
      setDescription(data.description);
      showToast('success', 'AI generated draft description — review before saving');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to generate AI description'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    saveMutation.mutate();
  };

  const handleDelete = () => {
    if (!task) return;
    if (window.confirm(`Delete task "${task.title}"?`)) {
      deleteMutation.mutate();
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || !task) return;
    commentMutation.mutate(commentBody.trim());
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !task) return;
    uploadMutation.mutate(file);
    e.target.value = '';
  };

  const handleOpenAttachment = async (file: TaskAttachment) => {
    if (!task) return;
    try {
      const blob = await downloadTaskAttachmentApi(task.id, file.filename);
      const objectUrl = URL.createObjectURL(blob);
      const popup = window.open(objectUrl, '_blank', 'noopener,noreferrer');
      if (!popup) {
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = file.originalName;
        link.click();
      }
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Failed to download attachment'));
    }
  };

  const availableBlockers = allProjectTasks.filter((t) => t.id !== task?.id);

  return (
    <>
      {isEditing && (
        <div className="mb-5 flex gap-1 border-b border-app-subtle overflow-x-auto no-scrollbar whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'details'
                ? 'border-app-primary text-app-primary'
                : 'border-transparent text-app-muted hover:text-app-primary'
            }`}
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'comments'
                ? 'border-app-primary text-app-primary'
                : 'border-transparent text-app-muted hover:text-app-primary'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            Comments &amp; Files ({task?._count.comments ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'activity'
                ? 'border-app-primary text-app-primary'
                : 'border-transparent text-app-muted hover:text-app-primary'
            }`}
          >
            <Activity className="h-4 w-4" />
            Activity
          </button>
        </div>
      )}

      {activeTab === 'details' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {!canSave && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                {userRole === 'VIEWER'
                  ? 'Viewers have read-only access.'
                  : 'Developers can only edit fields of tasks assigned to them (but can still comment & attach files).'}
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="block text-sm font-medium text-app-secondary"
            >
              Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              minLength={2}
              disabled={!canSave}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build REST API pagination"
              className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder:text-app-muted disabled:opacity-60 focus:border-app-strong focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="task-desc"
                className="block text-sm font-medium text-app-secondary"
              >
                Description
              </label>
              {canSave && (
                <button
                  type="button"
                  disabled={title.trim().length < 2 || aiDescriptionMutation.isPending}
                  onClick={() => aiDescriptionMutation.mutate()}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-app-ai hover:bg-app-elevated disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiDescriptionMutation.isPending
                    ? 'Generating...'
                    : 'Generate description with AI'}
                </button>
              )}
            </div>
            <textarea
              id="task-desc"
              rows={4}
              disabled={!canSave}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add clear acceptance criteria or implementation notes..."
              className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder:text-app-muted disabled:opacity-60 focus:border-app-strong focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-status"
                className="block text-sm font-medium text-app-secondary"
              >
                Status
              </label>
              <select
                id="task-status"
                disabled={!canSave}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary disabled:opacity-60 focus:border-app-strong focus:outline-none"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block text-sm font-medium text-app-secondary"
              >
                Priority
              </label>
              <select
                id="task-priority"
                disabled={!canSave}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary disabled:opacity-60 focus:border-app-strong focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-assignee"
                className="block text-sm font-medium text-app-secondary"
              >
                Assignee
              </label>
              <select
                id="task-assignee"
                disabled={!canSave || !canChangeAssignee}
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary disabled:opacity-60 focus:border-app-strong focus:outline-none"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.user.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-blocker"
                className="block text-sm font-medium text-app-secondary"
              >
                Blocked by (optional dependency)
              </label>
              <select
                id="task-blocker"
                disabled={!canSave}
                value={blockedByTaskId}
                onChange={(e) => setBlockedByTaskId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary disabled:opacity-60 focus:border-app-strong focus:outline-none"
              >
                <option value="">None</option>
                {availableBlockers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-start"
                className="block text-sm font-medium text-app-secondary"
              >
                Start date
              </label>
              <input
                id="task-start"
                type="date"
                disabled={!canSave}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary disabled:opacity-60 focus:border-app-strong focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="task-due"
                className="block text-sm font-medium text-app-secondary"
              >
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                disabled={!canSave}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary disabled:opacity-60 focus:border-app-strong focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-app-subtle">
            {canDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                Delete task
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
                {canSave ? 'Cancel' : 'Close'}
              </button>
              {canSave && (
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-all"
                >
                  {saveMutation.isPending
                    ? 'Saving...'
                    : isEditing
                      ? 'Save changes'
                      : 'Create task'}
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {isEditing && activeTab === 'comments' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-app-subtle bg-app-elevated p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-app-primary">
                <Paperclip className="h-4 w-4 text-app-ai" />
                Attachments ({localAttachments.length})
              </div>
              {isContributor && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-app-subtle bg-app-surface px-3 py-1.5 text-xs font-semibold text-app-primary hover:border-app-strong transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadMutation.isPending ? 'Uploading...' : 'Attach File'}
                  <input
                    type="file"
                    onChange={handleFileChange}
                    disabled={uploadMutation.isPending}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {localAttachments.length === 0 ? (
              <p className="text-xs text-app-muted">
                No files attached yet (max 5 MB: PNG, JPG, PDF, TXT, MD, CSV, DOCX, ZIP).
              </p>
            ) : (
              <ul className="space-y-2">
                {localAttachments.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between rounded-lg border border-app-subtle bg-app-surface px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-app-primary">
                        {file.originalName}
                      </p>
                      <p className="text-app-muted">
                        {formatFileSize(file.size)} • uploaded by {file.uploadedByName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenAttachment(file)}
                      className="inline-flex items-center gap-1 font-semibold text-app-primary hover:underline shrink-0 ml-3"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-app-primary">Discussion</h4>
            {isLoadingComments ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : comments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-app-subtle py-6 text-center text-xs text-app-muted">
                No comments yet. Mention teammates with @Name (e.g. @Priya) to notify them!
              </p>
            ) : (
              <ul className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {comments.map((comment) => (
                  <li
                    key={comment.id}
                    className="rounded-xl border border-app-subtle bg-app-elevated p-3 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-app-primary">
                        {comment.author.name}
                      </span>
                      <span className="text-[11px] text-app-muted">
                        {new Date(comment.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-app-secondary whitespace-pre-wrap">
                      {comment.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {isContributor && (
              <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write a comment... Tip: use @Rahul or @Priya to mention"
                  className="flex-1 rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder:text-app-muted focus:border-app-strong focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={commentMutation.isPending || !commentBody.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {isEditing && activeTab === 'activity' && (
        <div>
          {isLoadingActivity ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : activities.length === 0 ? (
            <p className="rounded-lg border border-dashed border-app-subtle py-8 text-center text-sm text-app-muted">
              No activity recorded for this task yet.
            </p>
          ) : (
            <ul className="divide-y divide-app-subtle max-h-80 overflow-y-auto">
              {activities.map((item) => (
                <li key={item.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-app-primary">{item.summary}</p>
                    <p className="mt-0.5 text-xs text-app-muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded bg-app-elevated border border-app-subtle px-2 py-0.5 text-[10px] font-semibold text-app-secondary shrink-0">
                    {item.action}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

export function TaskModal({ open, onClose, task, defaultStatus = 'TODO', ...rest }: TaskModalProps) {
  const isEditing = Boolean(task);
  const canSave = isEditing
    ? rest.userRole === 'ADMIN' ||
      rest.userRole === 'PROJECT_MANAGER' ||
      (rest.userRole === 'DEVELOPER' && task?.assigneeId === rest.currentUserId)
    : rest.userRole === 'ADMIN' || rest.userRole === 'PROJECT_MANAGER';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? task?.title || 'Task Details' : 'Create Task'}
      subtitle={
        !canSave
          ? 'Read-only view — your role cannot modify task fields.'
          : isEditing
            ? 'Manage task details, comments, file attachments, and audit history.'
            : 'Add a new task to this project.'
      }
      maxWidthClass="max-w-2xl"
    >
      {open && (
        <TaskModalBody
          key={`${task?.id || 'new-task'}-${defaultStatus}`}
          onClose={onClose}
          task={task}
          defaultStatus={defaultStatus}
          {...rest}
        />
      )}
    </Modal>
  );
}
