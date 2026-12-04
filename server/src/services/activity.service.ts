import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

interface RecordActivityInput {
  workspaceId: string;
  projectId?: string | null;
  taskId?: string | null;
  actorId: string;
  action: string;
  metadata?: Prisma.InputJsonValue;
}

const STATUS_LABEL: Record<string, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

function formatStatus(val: unknown): string {
  if (typeof val !== 'string') return 'Unknown';
  return STATUS_LABEL[val] || val;
}

export function formatActivitySummary(
  actorName: string,
  action: string,
  metadata: unknown
): string {
  const meta = (metadata && typeof metadata === 'object' ? metadata : {}) as Record<string, unknown>;
  const title = typeof meta.title === 'string' ? meta.title : 'a task';

  switch (action) {
    case 'TASK_CREATED':
      return `${actorName} created task "${title}"`;
    case 'TASK_STATUS_UPDATED':
      return `${actorName} changed "${title}" status from ${formatStatus(meta.fromStatus)} to ${formatStatus(meta.toStatus)}`;
    case 'TASK_UPDATED':
      return `${actorName} updated "${title}"`;
    case 'TASK_DELETED':
      return `${actorName} deleted task "${title}"`;
    case 'TASK_COMMENT_ADDED':
      return `${actorName} commented on "${title}"`;
    case 'TASK_ATTACHMENT_ADDED':
      return `${actorName} attached "${String(meta.fileName || 'a file')}" to "${title}"`;
    default:
      return `${actorName} performed ${action}`;
  }
}

export async function recordActivity(
  input: RecordActivityInput,
  tx: Prisma.TransactionClient = prisma
) {
  return tx.activityLog.create({
    data: {
      workspaceId: input.workspaceId,
      projectId: input.projectId ?? null,
      taskId: input.taskId ?? null,
      actorId: input.actorId,
      action: input.action,
      metadata: input.metadata ?? {},
    },
  });
}

export async function listProjectActivity(projectId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        actor: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        task: {
          select: { id: true, title: true },
        },
      },
    }),
    prisma.activityLog.count({ where: { projectId } }),
  ]);

  return {
    activities: logs.map((log) => ({
      ...log,
      summary: formatActivitySummary(log.actor.name, log.action, log.metadata),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listTaskActivity(taskId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        actor: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    }),
    prisma.activityLog.count({ where: { taskId } }),
  ]);

  return {
    activities: logs.map((log) => ({
      ...log,
      summary: formatActivitySummary(log.actor.name, log.action, log.metadata),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
