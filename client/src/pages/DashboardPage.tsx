import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, FolderPlus, ListChecks, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchProjectAnalyticsApi } from '../api/analytics.api';
import { fetchProjectTasksApi } from '../api/tasks.api';
import { fetchWorkspaceMembersApi } from '../api/workspaces.api';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { EmptyState } from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';
import { AppLayout, WorkspaceContextOutlet } from '../components/layout/AppLayout';
import { OverviewCards } from '../components/projects/OverviewCards';
import { TaskModal } from '../components/tasks/TaskModal';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE: Record<string, string> = {
  TODO: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  IN_PROGRESS: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  DONE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
};

const PRIORITY_BADGE: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  MEDIUM: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  HIGH: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  URGENT: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
};

function DashboardContent({
  selectedWorkspace,
  selectedProject,
  isLoadingWorkspaces,
  isLoadingProjects,
  openCreateWorkspace,
  openCreateProject,
}: WorkspaceContextOutlet) {
  const { user } = useAuth();
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const { data: analytics, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: ['project-analytics', selectedProject?.id],
    queryFn: () => fetchProjectAnalyticsApi(selectedProject!.id),
    enabled: Boolean(selectedProject?.id),
  });

  const { data: members = [] } = useQuery({
    queryKey: ['workspace-members', selectedWorkspace?.id],
    queryFn: () => fetchWorkspaceMembersApi(selectedWorkspace!.id),
    enabled: Boolean(selectedWorkspace?.id),
  });

  const { data: projectTasksData } = useQuery({
    queryKey: ['project-tasks', selectedProject?.id, 'dashboard-quick'],
    queryFn: () => fetchProjectTasksApi(selectedProject!.id, { page: 1, limit: 50 }),
    enabled: Boolean(selectedProject?.id) && newTaskOpen,
  });

  if (isLoadingWorkspaces || isLoadingProjects) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-72" />
        <OverviewCards
          totalTasks={0}
          completedTasks={0}
          inProgressTasks={0}
          overdueTasks={0}
          isLoading
        />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!selectedWorkspace) {
    return (
      <EmptyState
        title="No workspaces found"
        description="Create your first team workspace to organize projects, invite teammates, and track tasks."
        action={
          <button
            type="button"
            onClick={openCreateWorkspace}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Workspace
          </button>
        }
      />
    );
  }

  const canManageProjects =
    selectedWorkspace.role === 'ADMIN' || selectedWorkspace.role === 'PROJECT_MANAGER';

  if (!selectedProject) {
    return (
      <EmptyState
        title={`No projects in "${selectedWorkspace.name}"`}
        description="Create a project in this workspace to start tracking tasks on a Kanban board."
        action={
          canManageProjects ? (
            <button
              type="button"
              onClick={openCreateProject}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <FolderPlus className="h-4 w-4" />
              Create Project
            </button>
          ) : undefined
        }
      />
    );
  }

  const summary = analytics?.summary ?? {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    todoTasks: 0,
    overdueTasks: 0,
    completionPercentage: 0,
  };

  return (
    <div className="space-y-6">
      {/* Workspace & Project Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {selectedWorkspace.name}
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {selectedWorkspace.role}
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              {selectedProject.status}
            </span>
          </div>
          <h2 className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {selectedProject.name}
          </h2>
          {selectedProject.description && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              {selectedProject.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManageProjects && (
            <button
              type="button"
              onClick={() => setNewTaskOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )}
          <Link
            to={`/projects/${selectedProject.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm transition-colors"
          >
            Open Kanban Board
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Real Database Summary Cards */}
      <OverviewCards
        totalTasks={summary.totalTasks}
        completedTasks={summary.completedTasks}
        inProgressTasks={summary.inProgressTasks}
        overdueTasks={summary.overdueTasks}
        isLoading={isLoadingAnalytics}
      />

      {/* Main Grid: Recent Tasks + Embedded AI Assistant Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Project Tasks
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live snapshot • {summary.completionPercentage}% completed overall
              </p>
            </div>
            <Link
              to={`/projects/${selectedProject.id}`}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              View board →
            </Link>
          </div>

          {isLoadingAnalytics ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !analytics || analytics.recentTasks.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 mb-3">
                <ListChecks className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No tasks in {selectedProject.name} yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Add your first task or extract action items from meeting notes using the AI
                Assistant.
              </p>
              {canManageProjects && (
                <button
                  type="button"
                  onClick={() => setNewTaskOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create First Task
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.recentTasks.map((task) => (
                <li key={task.id}>
                  <Link
                    to={`/projects/${selectedProject.id}`}
                    className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>Assignee: {task.assignee?.name ?? 'Unassigned'}</span>
                        {task.dueDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          PRIORITY_BADGE[task.priority] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_BADGE[task.status] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {task.status.replace('_', ' ')}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Embedded AI Project Assistant Panel */}
        <AiAssistantPanel
          workspaceId={selectedWorkspace.id}
          projectId={selectedProject.id}
          userRole={selectedWorkspace.role}
        />
      </div>

      {/* Quick Create Task Modal right from Dashboard */}
      <TaskModal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        projectId={selectedProject.id}
        task={null}
        defaultStatus="TODO"
        members={members}
        allProjectTasks={projectTasksData?.tasks ?? []}
        userRole={selectedWorkspace.role}
        currentUserId={user?.id || ''}
      />
    </div>
  );
}

export function DashboardPage() {
  return <AppLayout title="Overview">{(ctx) => <DashboardContent {...ctx} />}</AppLayout>;
}
