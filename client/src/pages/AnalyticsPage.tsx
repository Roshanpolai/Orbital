import { useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchProjectAnalyticsApi } from '../api/analytics.api';
import { EmptyState } from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';
import { AppLayout, WorkspaceContextOutlet } from '../components/layout/AppLayout';
import { OverviewCards } from '../components/projects/OverviewCards';

const PRIORITY_COLORS: Record<string, string> = {
  URGENT: '#e11d48',
  HIGH: '#f97316',
  MEDIUM: '#4f46e5',
  LOW: '#64748b',
};

function AnalyticsContent({
  selectedWorkspace,
  selectedProject,
  isLoadingWorkspaces,
  isLoadingProjects,
}: WorkspaceContextOutlet) {
  const { data: analytics, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: ['project-analytics', selectedProject?.id],
    queryFn: () => fetchProjectAnalyticsApi(selectedProject!.id),
    enabled: Boolean(selectedProject?.id),
  });

  if (isLoadingWorkspaces || isLoadingProjects) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!selectedWorkspace || !selectedProject) {
    return (
      <EmptyState
        title="No project selected"
        description="Select a workspace and project from the sidebar to view analytics and reports."
      />
    );
  }

  const summary = analytics?.summary ?? {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    todoTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    completionPercentage: 0,
  };

  return (
    <div className="space-y-6">
      {/* Header & Completion Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {selectedWorkspace.name} • Analytics &amp; Reports
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {selectedProject.name}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Pending tasks:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {summary.pendingTasks}
            </span>{' '}
            ({summary.todoTasks} To Do, {summary.inProgressTasks} In Progress)
          </p>
        </div>

        <div className="w-full sm:w-64">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            <span>Completion Progress</span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {summary.completionPercentage}%
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${summary.completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Subtle Management Reminder */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
        <p>
          <span className="font-semibold text-slate-800 dark:text-white">Note for team leads:</span>{' '}
          Task counts and completion rates are only one indicator of team progress—task complexity,
          code reviews, mentoring, and unblocking teammates matter equally.
        </p>
      </div>

      {/* Summary Cards */}
      <OverviewCards
        totalTasks={summary.totalTasks}
        completedTasks={summary.completedTasks}
        inProgressTasks={summary.inProgressTasks}
        overdueTasks={summary.overdueTasks}
        isLoading={isLoadingAnalytics}
      />

      {isLoadingAnalytics ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Tasks Completed vs Pending per Team Member */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Tasks by Team Member
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Completed vs pending tasks assigned per member
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.memberStats ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weekly Completion Trends */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Weekly Completion Trends
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Tasks created vs completed over the last 6 weeks
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics?.weeklyTrends ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#6366f1"
                    fill="#6366f1"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Priority Breakdown */}
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Tasks by Priority
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Distribution of urgent, high, medium, and low priority tasks
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.priorityBreakdown ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                  <XAxis dataKey="priority" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]}>
                    {(analytics?.priorityBreakdown ?? []).map((entry) => (
                      <Cell
                        key={entry.priority}
                        fill={PRIORITY_COLORS[entry.priority] || '#6366f1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AnalyticsPage() {
  return (
    <AppLayout title="Analytics & Reports">
      {(ctx) => <AnalyticsContent {...ctx} />}
    </AppLayout>
  );
}
