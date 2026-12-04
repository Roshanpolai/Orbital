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
  TODO: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  IN_PROGRESS: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  DONE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  LOW: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  MEDIUM: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  HIGH: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  URGENT: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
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
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {project.workspaceName} • {project.role}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{project.name}</h2>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              {project.status}
            </span>
          </div>
          {project.description && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={layoutCtx.openMembersModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Users className="h-4 w-4" />
            Members
          </button>

          {project.role !== 'VIEWER' && (
            <button
              type="button"
              onClick={() => setMeetingModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-4 w-4" />
                Edit Project
              </button>
              <button
                type="button"
                onClick={() => openNewTaskModal('TODO')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                New Task
              </button>
            </>
          )}
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => {
              setViewMode('board');
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              viewMode === 'board'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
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
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              viewMode === 'list'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <List className="h-4 w-4" />
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('activity')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              viewMode === 'activity'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Activity className="h-4 w-4" />
            Activity History
          </button>
        </div>
      </div>

      {/* Filters Toolbar (Board & List views) */}
      {viewMode !== 'activity' && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tasks by title or description..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TaskStatus | '');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">All Assignees</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.user.name}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 cursor-pointer select-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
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
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          {isLoadingTasks ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No tasks match your current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Assignee</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Files</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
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
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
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
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {task.assignee?.name ?? 'Unassigned'}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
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
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'activity' && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Project Activity History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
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
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No activity recorded in this project yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {activityResponse.activities.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm text-slate-800 dark:text-slate-200">{item.summary}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {item.action}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {activityResponse && activityResponse.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
              <span>
                Page {activityResponse.pagination.page} of{' '}
                {activityResponse.pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activityResponse.pagination.page <= 1}
                  onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={
                    activityResponse.pagination.page >= activityResponse.pagination.totalPages
                  }
                  onClick={() => setActivityPage((p) => p + 1)}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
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
