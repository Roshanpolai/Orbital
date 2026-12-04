import { TaskPriority, TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { getCachedJson, setCachedJson } from '../utils/cache';

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun
  const diff = (day + 6) % 7; // Monday as week start
  d.setDate(d.getDate() - diff);
  return d;
}

function formatWeekLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export async function getProjectAnalytics(projectId: string) {
  const cacheKey = `analytics:project:${projectId}`;
  const cached = await getCachedJson<Record<string, unknown>>(cacheKey);
  if (cached) {
    return cached;
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      workspaceId: true,
      name: true,
      description: true,
      status: true,
    },
  });

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  const [tasks, members] = await Promise.all([
    prisma.task.findMany({
      where: { projectId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueDate: true,
        createdAt: true,
        updatedAt: true,
        assigneeId: true,
        assignee: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    }),
    prisma.workspaceMember.findMany({
      where: { workspaceId: project.workspaceId },
      include: {
        user: { select: { id: true, name: true } },
      },
    }),
  ]);

  const now = new Date();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === TaskStatus.DONE).length;
  const inProgressTasks = tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
  const todoTasks = tasks.filter((t) => t.status === TaskStatus.TODO).length;
  const pendingTasks = todoTasks + inProgressTasks;
  const overdueTasks = tasks.filter(
    (t) => t.status !== TaskStatus.DONE && t.dueDate !== null && t.dueDate < now
  ).length;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Tasks completed & pending per team member
  const memberMap = new Map<
    string,
    { userId: string; name: string; completed: number; pending: number; total: number }
  >();

  for (const m of members) {
    memberMap.set(m.user.id, {
      userId: m.user.id,
      name: m.user.name,
      completed: 0,
      pending: 0,
      total: 0,
    });
  }

  for (const t of tasks) {
    const key = t.assigneeId || 'unassigned';
    const existing = memberMap.get(key) || {
      userId: key,
      name: t.assignee?.name || 'Unassigned',
      completed: 0,
      pending: 0,
      total: 0,
    };
    existing.total += 1;
    if (t.status === TaskStatus.DONE) {
      existing.completed += 1;
    } else {
      existing.pending += 1;
    }
    memberMap.set(key, existing);
  }

  const memberStats = Array.from(memberMap.values()).sort(
    (a, b) => b.completed - a.completed || b.total - a.total
  );

  // Weekly completion & creation trends for the last 6 weeks
  const currentWeekStart = getWeekStart(now);
  const weekBuckets: Array<{ start: Date; week: string; created: number; completed: number }> = [];

  for (let i = 5; i >= 0; i--) {
    const start = new Date(currentWeekStart);
    start.setDate(start.getDate() - i * 7);
    weekBuckets.push({
      start,
      week: formatWeekLabel(start),
      created: 0,
      completed: 0,
    });
  }

  for (const t of tasks) {
    const createdWeek = getWeekStart(t.createdAt).getTime();
    const updatedWeek = getWeekStart(t.updatedAt).getTime();

    for (const bucket of weekBuckets) {
      const bucketTime = bucket.start.getTime();
      if (createdWeek === bucketTime) {
        bucket.created += 1;
      }
      if (t.status === TaskStatus.DONE && updatedWeek === bucketTime) {
        bucket.completed += 1;
      }
    }
  }

  const weeklyTrends = weekBuckets.map(({ week, created, completed }) => ({
    week,
    created,
    completed,
  }));

  const priorityOrder: TaskPriority[] = [
    TaskPriority.URGENT,
    TaskPriority.HIGH,
    TaskPriority.MEDIUM,
    TaskPriority.LOW,
  ];
  const priorityBreakdown = priorityOrder.map((priority) => ({
    priority,
    count: tasks.filter((t) => t.priority === priority).length,
  }));

  const recentTasks = tasks.slice(0, 6).map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
    assignee: t.assignee,
  }));

  const result = {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      status: project.status,
    },
    summary: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      pendingTasks,
      overdueTasks,
      completionPercentage,
    },
    memberStats,
    weeklyTrends,
    priorityBreakdown,
    recentTasks,
  };

  await setCachedJson(cacheKey, result, projectId, 60);
  return result;
}
