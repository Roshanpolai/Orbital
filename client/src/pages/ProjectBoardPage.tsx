import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Kanban,
  List,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { fetchProjectActivityApi, fetchProjectApi } from '../api/projects.api';
import { fetchProjectTasksApi, TaskFilters, updateTaskApi } from '../api/tasks.api';
import { fetchWorkspaceMembersApi } from '../api/workspaces.api';
import { MeetingNotesModal } from '../components/ai/MeetingNotesModal';
import { EmptyState } from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';
import { AppLayout, WorkspaceContextOutlet } from '../components/layout/AppLayout';
import { ProjectModal } from '../components/projects/ProjectModal';
import { KanbanBoard } from '../components/tasks/KanbanBoard';
import { TaskModal } from '../components/tasks/TaskModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { PaginationMeta, Task, TaskPriority, TaskStatus } from '../types';

type ViewMode = 'board' | 'list' | 'activity';

const STATUS_BADGE: Record<TaskStatus, string> = {
  TODO: 'bg-app-elevated text-app-secondary',
  IN_PROGRESS: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  DONE: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  LOW: 'bg-app-elevated text-app-muted',
  MEDIUM: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
  HIGH: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  URGENT: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
};

function computeOptimisticTasks(
  currentTasks: Task[],
  taskId: string,
  targetStatus: TaskStatus,
  targetPosition: number
): Task[] {
  const movingTask = currentTasks.find((t) => t.id === taskId);
  if (!movingTask) return currentTasks;

  const updatedMoving: Task = { ...movingTask, status: targetStatus, position: targetPosition };
  const others = currentTasks.filter((t) => t.id !== taskId);

  const targetCol = others
    .filter((t) => t.status === targetStatus)
    .sort((a, b) => a.position - b.position);

  const clampedPos = Math.max(0, Math.min(targetPosition, targetCol.length));
  targetCol.splice(clampedPos, 0, updatedMoving);
  const reindexedTarget = targetCol.map((t, idx) => ({ ...t, position: idx }));

  const remaining = others.filter((t) => t.status !== targetStatus);
  return [...remaining, ...reindexedTarget];
}

function ProjectBoardContent({
  projectId,
  layoutCtx,
}: {
  projectId: string;
  layoutCtx: WorkspaceContextOutlet;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [defaultNewTaskStatus, setDefaultNewTaskStatus] = useState<TaskStatus>('TODO');
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);

  const limit = viewMode === 'list' ? 10 : 100;

  const filters: TaskFilters = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      status: statusFilter,
      priority: priorityFilter,
      assigneeId: assigneeFilter || undefined,
      overdue: overdueOnly,
      page,
      limit,
    }),
    [debouncedSearch, statusFilter, priorityFilter, assigneeFilter, overdueOnly, page, limit]
  );

  const {
    data: project,
    isLoading: isLoadingProject,
    error: projectError,
  } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => fetchProjectApi(projectId),
  });

  const { data: tasksResponse, isLoading: isLoadingTasks } = useQuery({
    queryKey: ['project-tasks', projectId, filters],
    queryFn: () => fetchProjectTasksApi(projectId, filters),
    enabled: Boolean(project),
  });

  const { data: activityResponse, isLoading: isLoadingActivity } = useQuery({
    queryKey: ['project-activity', projectId, activityPage],
    queryFn: () => fetchProjectActivityApi(projectId, activityPage, 20),
    enabled: Boolean(project) && viewMode === 'activity',
  });

  const { data: members = [] } = useQuery({
    queryKey: ['workspace-members', project?.workspaceId],
    queryFn: () => fetchWorkspaceMembersApi(project!.workspaceId),
    enabled: Boolean(project?.workspaceId),
  });

  const tasks = tasksResponse?.tasks ?? [];
  const pagination = tasksResponse?.pagination ?? { page: 1, limit, total: 0, totalPages: 1 };

  const moveTaskMutation = useMutation({
    mutationFn: ({
      taskId,
      status,
      position,
    }: {
      taskId: string;
      status: TaskStatus;
      position: number;
    }) => updateTaskApi(taskId, { status, position }),
    onMutate: async ({ taskId, status, position }) => {
      const queryKey = ['project-tasks', projectId, filters];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<{ tasks: Task[]; pagination: PaginationMeta }>(
        queryKey
      );

      if (previous) {
        queryClient.setQueryData(queryKey, {
          ...previous,
          tasks: computeOptimisticTasks(previous.tasks, taskId, status, position),
        });
      }

      return { previous, queryKey };
    },
    onError: (err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
      showToast('error', getErrorMessage(err, 'Failed to move task'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-analytics', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-activity', projectId] });
    },
  });

  if (isLoadingProject) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <EmptyState
        title="Unable to load project"
        description={getErrorMessage(projectError, 'Project not found or access denied.')}
        action={
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90"
          >
            Back to Dashboard
          </button>
        }
      />
    );
  }

  const canManageProject =
    project.role === 'ADMIN' || project.role === 'PROJECT_MANAGER';

  const openNewTaskModal = (status: TaskStatus = 'TODO') => {
    setSelectedTask(null);
    setDefaultNewTaskStatus(status);
    setTaskModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Project Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-app-ai">
            {project.workspaceName} • {project.role}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-app-primary">{project.name}</h2>
            <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              {project.status}
            </span>
          </div>
          {project.description && (
            <p className="mt-1 text-sm text-app-muted max-w-2xl">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={layoutCtx.openMembersModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-app-elevated px-3 py-2 text-sm font-medium text-app-secondary hover:text-app-primary transition-colors"
          >
            <Users className="h-4 w-4" />
            Members
          </button>

          {project.role !== 'VIEWER' && (
            <button
              type="button"
              onClick={() => setMeetingModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/12 px-3 py-2 text-sm font-medium text-app-ai hover:bg-violet-500/20 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              Meeting Notes AI
            </button>
          )}

          {canManageProject && (
            <>
              <button
                type="button"
                onClick={() => setEditProjectOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-app-elevated px-3 py-2 text-sm font-medium text-app-secondary hover:text-app-primary transition-colors"
              >
                <Edit3 className="h-4 w-4" />
                Edit Project
              </button>
              <button
                type="button"
                onClick={() => openNewTaskModal('TODO')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90 shadow-sm transition-all"
              >
                <Plus className="h-4 w-4" />
                New Task
              </button>
            </>
          )}
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex items-center justify-between border-b border-app-subtle overflow-x-auto no-scrollbar">
        <div className="flex gap-1 whitespace-nowrap">
          <button
            type="button"
            onClick={() => {
              setViewMode('board');
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-3 sm:px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              viewMode === 'board'
                ? 'border-app-primary text-app-primary'
                : 'border-transparent text-app-muted hover:text-app-primary'
            }`}
          >
            <Kanban className="h-4 w-4" />
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('list');
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-3 sm:px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              viewMode === 'list'
                ? 'border-app-primary text-app-primary'
                : 'border-transparent text-app-muted hover:text-app-primary'
            }`}
          >
            <List className="h-4 w-4" />
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('activity')}
            className={`inline-flex items-center gap-2 border-b-2 px-3 sm:px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              viewMode === 'activity'
                ? 'border-app-primary text-app-primary'
                : 'border-transparent text-app-muted hover:text-app-primary'
            }`}
          >
            <Activity className="h-4 w-4" />
            Activity History
          </button>
        </div>
      </div>

      {/* Filters Toolbar (Board & List views) */}
      {viewMode !== 'activity' && (
        <div className="flex flex-col gap-3 rounded-xl surface-card p-3.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-app-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tasks by title or description..."
              className="w-full rounded-lg bg-app-elevated py-2 pl-9 pr-3 text-sm text-app-primary placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TaskStatus | '');
              setPage(1);
            }}
            className="rounded-lg bg-app-elevated px-3 py-2 text-sm text-app-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value as TaskPriority | '');
              setPage(1);
            }}
            className="rounded-lg bg-app-elevated px-3 py-2 text-sm text-app-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg bg-app-elevated px-3 py-2 text-sm text-app-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="">All Assignees</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.user.name}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 rounded-lg bg-app-elevated px-3 py-2 text-sm text-app-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded accent-indigo-500"
            />
            Overdue only
          </label>
        </div>
      )}

      {/* Main View Content */}
      {viewMode === 'board' && (
        <>
          {isLoadingTasks ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Skeleton className="h-96 w-full" />
              <Skeleton className="h-96 w-full" />
              <Skeleton className="h-96 w-full" />
            </div>
          ) : (
            <KanbanBoard
              tasks={tasks}
              userRole={project.role}
              currentUserId={user?.id || ''}
              onMoveTask={(taskId, targetStatus, targetPosition) =>
                moveTaskMutation.mutate({ taskId, status: targetStatus, position: targetPosition })
              }
              onSelectTask={(task) => {
                setSelectedTask(task);
                setTaskModalOpen(true);
              }}
              onAddTaskInColumn={(status) => openNewTaskModal(status)}
            />
          )}
        </>
      )}

      {viewMode === 'list' && (
        <div className="rounded-xl surface-card overflow-hidden">
          {isLoadingTasks ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-app-muted">
              No tasks match your current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-app-subtle text-sm">
                <thead className="bg-app-elevated text-left text-xs font-semibold uppercase tracking-wider text-app-muted">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Assignee</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Files</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-subtle bg-app-surface">
                  {tasks.map((task) => {
                    const attachmentCount = Array.isArray(task.attachments)
                      ? task.attachments.length
                      : 0;
                    return (
                      <tr
                        key={task.id}
                        onClick={() => {
                          setSelectedTask(task);
                          setTaskModalOpen(true);
                        }}
                        className="cursor-pointer hover:bg-app-elevated transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-app-primary">
                          {task.title}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[task.status]}`}
                          >
                            {task.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PRIORITY_BADGE[task.priority]}`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-app-secondary">
                          {task.assignee?.name ?? 'Unassigned'}
                        </td>
                        <td className="px-4 py-3 text-app-muted">
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-app-muted">
                          {attachmentCount > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="h-3.5 w-3.5" />
                              {attachmentCount}
                            </span>
                          ) : (
                            '0'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex items-center justify-between border-t border-app-subtle bg-app-elevated px-4 py-3 text-xs text-app-secondary">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-app-subtle bg-app-surface px-2.5 py-1.5 font-medium hover:bg-app-elevated disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-md border border-app-subtle bg-app-surface px-2.5 py-1.5 font-medium hover:bg-app-elevated disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'activity' && (
        <div className="rounded-xl surface-card overflow-hidden">
          <div className="border-b border-app-subtle px-5 py-4">
            <h3 className="text-base font-semibold text-app-primary">
              Project Activity History
            </h3>
            <p className="text-xs text-app-muted">
              Chronological audit log of task changes, comments, and attachments
            </p>
          </div>

          {isLoadingActivity ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !activityResponse || activityResponse.activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-app-muted">
              No activity recorded in this project yet.
            </div>
          ) : (
            <ul className="divide-y divide-app-subtle">
              {activityResponse.activities.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm text-app-primary">{item.summary}</p>
                    <p className="text-xs text-app-muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-app-elevated border border-app-subtle px-2.5 py-0.5 text-[11px] font-semibold text-app-secondary">
                    {item.action}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {activityResponse && activityResponse.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-app-subtle bg-app-elevated px-5 py-3 text-xs text-app-secondary">
              <span>
                Page {activityResponse.pagination.page} of{' '}
                {activityResponse.pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activityResponse.pagination.page <= 1}
                  onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                  className="rounded border border-app-subtle bg-app-surface px-2.5 py-1 hover:bg-app-elevated disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={
                    activityResponse.pagination.page >= activityResponse.pagination.totalPages
                  }
                  onClick={() => setActivityPage((p) => p + 1)}
                  className="rounded border border-app-subtle bg-app-surface px-2.5 py-1 hover:bg-app-elevated disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Task Detail / Create Modal */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        projectId={project.id}
        task={selectedTask}
        defaultStatus={defaultNewTaskStatus}
        members={members}
        allProjectTasks={tasks}
        userRole={project.role}
        currentUserId={user?.id || ''}
      />

      {/* Edit Project Modal */}
      <ProjectModal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        workspaceId={project.workspaceId}
        project={project}
        onDeleted={() => navigate('/dashboard')}
      />

      {/* AI Meeting Notes Modal */}
      <MeetingNotesModal
        open={meetingModalOpen}
        onClose={() => setMeetingModalOpen(false)}
        projectId={project.id}
        members={members}
        userRole={project.role}
      />
    </div>
  );
}

export function ProjectBoardPage() {
  const { projectId } = useParams<{ projectId: string }>();

  return (
    <AppLayout title="Project Board">
      {(layoutCtx) =>
        projectId ? (
          <ProjectBoardContent projectId={projectId} layoutCtx={layoutCtx} />
        ) : (
          <EmptyState
            title="No project selected"
            description="Choose a project from the sidebar to view its Kanban board."
          />
        )
      }
    </AppLayout>
  );
}
