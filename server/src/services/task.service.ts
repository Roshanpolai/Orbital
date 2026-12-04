import crypto from 'crypto';
import { Prisma, TaskPriority, TaskStatus, WorkspaceRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { getCachedJson, invalidateProjectCache, setCachedJson } from '../utils/cache';
import { recordActivity } from './activity.service';
import { createNotification } from './notification.service';
import { emitToWorkspace } from './socket.service';

const taskInclude = {
  assignee: {
    select: { id: true, name: true, email: true, avatarUrl: true },
  },
  createdBy: {
    select: { id: true, name: true, email: true },
  },
  blockedByTask: {
    select: { id: true, title: true, status: true },
  },
  _count: {
    select: { comments: true },
  },
} satisfies Prisma.TaskInclude;

const STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};

function parseDateValue(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, 'INVALID_DATE', 'Invalid date format');
  }
  return parsed;
}

async function assertAssigneeInWorkspace(workspaceId: string, assigneeId: string) {
  const member = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: assigneeId,
      },
    },
    select: { id: true },
  });

  if (!member) {
    throw new AppError(400, 'INVALID_ASSIGNEE', 'Assignee must be a member of this workspace');
  }
}

async function assertDependencyInProject(
  projectId: string,
  blockedByTaskId: string,
  currentTaskId?: string
) {
  if (currentTaskId && blockedByTaskId === currentTaskId) {
    throw new AppError(400, 'INVALID_DEPENDENCY', 'A task cannot depend on itself');
  }

  const dependency = await prisma.task.findUnique({
    where: { id: blockedByTaskId },
    select: { projectId: true },
  });

  if (!dependency || dependency.projectId !== projectId) {
    throw new AppError(
      400,
      'INVALID_DEPENDENCY',
      'Blocking task must belong to the same project'
    );
  }
}

export async function listTasksByProject(
  projectId: string,
  filters: {
    search?: string;
    priority?: TaskPriority;
    assigneeId?: string;
    status?: TaskStatus;
    overdue?: 'true' | 'false';
    page: number;
    limit: number;
  }
) {
  const queryHash = crypto
    .createHash('sha1')
    .update(JSON.stringify(filters))
    .digest('hex');
  const cacheKey = `tasks:project:${projectId}:${queryHash}`;

  const cached = await getCachedJson<{
    tasks: unknown[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>(cacheKey);
  if (cached) {
    return cached;
  }

  const where: Prisma.TaskWhereInput = { projectId };

  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: 'insensitive' } },
      { description: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  if (filters.priority) {
    where.priority = filters.priority;
  }

  if (filters.assigneeId) {
    where.assigneeId = filters.assigneeId;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.overdue === 'true') {
    where.status = { not: TaskStatus.DONE };
    where.dueDate = { lt: new Date() };
  }

  const skip = (filters.page - 1) * filters.limit;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy: [{ status: 'asc' }, { position: 'asc' }, { createdAt: 'asc' }],
      skip,
      take: filters.limit,
      include: taskInclude,
    }),
    prisma.task.count({ where }),
  ]);

  const result = {
    tasks,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
  };

  await setCachedJson(cacheKey, result, projectId, 60);
  return result;
}

export async function createTask(
  actorId: string,
  actorName: string,
  workspaceId: string,
  input: {
    projectId: string;
    title: string;
    description?: string | null;
    assigneeId?: string | null;
    priority?: TaskPriority;
    status?: TaskStatus;
    position?: number;
    startDate?: string | null;
    dueDate?: string | null;
    blockedByTaskId?: string | null;
  }
) {
  if (input.assigneeId) {
    await assertAssigneeInWorkspace(workspaceId, input.assigneeId);
  }
  if (input.blockedByTaskId) {
    await assertDependencyInProject(input.projectId, input.blockedByTaskId);
  }

  const targetStatus = input.status ?? TaskStatus.TODO;

  const task = await prisma.$transaction(async (tx) => {
    let targetPosition = input.position;
    if (targetPosition === undefined) {
      const lastInColumn = await tx.task.findFirst({
        where: { projectId: input.projectId, status: targetStatus },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      targetPosition = lastInColumn ? lastInColumn.position + 1 : 0;
    }

    const created = await tx.task.create({
      data: {
        projectId: input.projectId,
        title: input.title,
        description: input.description ?? null,
        assigneeId: input.assigneeId ?? null,
        priority: input.priority ?? TaskPriority.MEDIUM,
        status: targetStatus,
        position: targetPosition,
        startDate: parseDateValue(input.startDate) ?? null,
        dueDate: parseDateValue(input.dueDate) ?? null,
        blockedByTaskId: input.blockedByTaskId ?? null,
        createdById: actorId,
      },
      include: taskInclude,
    });

    await recordActivity(
      {
        workspaceId,
        projectId: input.projectId,
        taskId: created.id,
        actorId,
        action: 'TASK_CREATED',
        metadata: {
          title: created.title,
          status: created.status,
          priority: created.priority,
        },
      },
      tx
    );

    return created;
  });

  if (task.assigneeId && task.assigneeId !== actorId) {
    await createNotification({
      userId: task.assigneeId,
      type: 'TASK_ASSIGNED',
      title: 'New task assigned',
      message: `${actorName} assigned you "${task.title}"`,
      entityId: task.id,
    });
  }

  await invalidateProjectCache(input.projectId);
  emitToWorkspace(workspaceId, 'task:changed', {
    projectId: input.projectId,
    taskId: task.id,
  });

  return task;
}

export async function updateTask(
  taskId: string,
  actorId: string,
  actorName: string,
  actorRole: WorkspaceRole,
  input: {
    title?: string;
    description?: string | null;
    assigneeId?: string | null;
    priority?: TaskPriority;
    status?: TaskStatus;
    position?: number;
    startDate?: string | null;
    dueDate?: string | null;
    blockedByTaskId?: string | null;
  }
) {
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        select: { id: true, workspaceId: true },
      },
    },
  });

  if (!existing) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }

  // Developers can only update tasks assigned to them, and cannot reassign tasks
  if (actorRole === WorkspaceRole.DEVELOPER) {
    if (existing.assigneeId !== actorId) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Developers can only update tasks assigned to them'
      );
    }
    if (input.assigneeId !== undefined && input.assigneeId !== existing.assigneeId) {
      throw new AppError(403, 'FORBIDDEN', 'Developers cannot reassign tasks');
    }
  }

  if (input.assigneeId) {
    await assertAssigneeInWorkspace(existing.project.workspaceId, input.assigneeId);
  }
  if (input.blockedByTaskId) {
    await assertDependencyInProject(existing.projectId, input.blockedByTaskId, existing.id);
  }

  const targetStatus = input.status ?? existing.status;
  const isMovingOrReordering = input.status !== undefined || input.position !== undefined;

  const updated = await prisma.$transaction(async (tx) => {
    let nextPosition = existing.position;

    if (isMovingOrReordering) {
      const siblings = await tx.task.findMany({
        where: {
          projectId: existing.projectId,
          status: targetStatus,
          id: { not: existing.id },
        },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        select: { id: true },
      });

      const requestedPos = input.position ?? siblings.length;
      const clampedPos = Math.max(0, Math.min(requestedPos, siblings.length));
      nextPosition = clampedPos;

      const orderedIds = siblings.map((s) => s.id);
      orderedIds.splice(clampedPos, 0, existing.id);

      for (let idx = 0; idx < orderedIds.length; idx++) {
        const id = orderedIds[idx]!;
        if (id !== existing.id) {
          await tx.task.update({
            where: { id },
            data: { position: idx },
          });
        }
      }

      if (targetStatus !== existing.status) {
        const oldSiblings = await tx.task.findMany({
          where: {
            projectId: existing.projectId,
            status: existing.status,
            id: { not: existing.id },
          },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: { id: true },
        });

        for (let idx = 0; idx < oldSiblings.length; idx++) {
          await tx.task.update({
            where: { id: oldSiblings[idx]!.id },
            data: { position: idx },
          });
        }
      }
    }

    const updateData: Prisma.TaskUncheckedUpdateInput = {};
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.assigneeId !== undefined) updateData.assigneeId = input.assigneeId;
    if (input.priority !== undefined) updateData.priority = input.priority;
    if (input.status !== undefined) updateData.status = input.status;
    if (isMovingOrReordering) updateData.position = nextPosition;
    if (input.startDate !== undefined) updateData.startDate = parseDateValue(input.startDate);
    if (input.dueDate !== undefined) updateData.dueDate = parseDateValue(input.dueDate);
    if (input.blockedByTaskId !== undefined) updateData.blockedByTaskId = input.blockedByTaskId;

    const saved = await tx.task.update({
      where: { id: existing.id },
      data: updateData,
      include: taskInclude,
    });

    const action =
      input.status !== undefined && input.status !== existing.status
        ? 'TASK_STATUS_UPDATED'
        : 'TASK_UPDATED';

    await recordActivity(
      {
        workspaceId: existing.project.workspaceId,
        projectId: existing.projectId,
        taskId: saved.id,
        actorId,
        action,
        metadata: {
          title: saved.title,
          fromStatus: existing.status,
          toStatus: saved.status,
          fromPriority: existing.priority,
          toPriority: saved.priority,
          fromAssigneeId: existing.assigneeId,
          toAssigneeId: saved.assigneeId,
        },
      },
      tx
    );

    return saved;
  });

  // Real-time notifications for assignment and status changes
  const notifiedUsers = new Set<string>([actorId]);

  if (
    input.assigneeId &&
    input.assigneeId !== existing.assigneeId &&
    !notifiedUsers.has(input.assigneeId)
  ) {
    notifiedUsers.add(input.assigneeId);
    await createNotification({
      userId: input.assigneeId,
      type: 'TASK_ASSIGNED',
      title: 'Task assigned to you',
      message: `${actorName} assigned you "${updated.title}"`,
      entityId: updated.id,
    });
  }

  if (input.status !== undefined && input.status !== existing.status) {
    const isCompleted = updated.status === TaskStatus.DONE;
    const recipients = [updated.assigneeId, updated.createdById].filter(
      (id): id is string => Boolean(id) && !notifiedUsers.has(id!)
    );

    for (const recipientId of Array.from(new Set(recipients))) {
      notifiedUsers.add(recipientId);
      await createNotification({
        userId: recipientId,
        type: isCompleted ? 'TASK_COMPLETED' : 'TASK_STATUS_CHANGED',
        title: isCompleted ? 'Task completed' : 'Task status updated',
        message: isCompleted
          ? `${actorName} marked "${updated.title}" as Done`
          : `${actorName} moved "${updated.title}" to ${STATUS_LABEL[updated.status]}`,
        entityId: updated.id,
      });
    }
  }

  await invalidateProjectCache(existing.projectId);
  emitToWorkspace(existing.project.workspaceId, 'task:changed', {
    projectId: existing.projectId,
    taskId: updated.id,
  });

  return updated;
}

export async function deleteTask(taskId: string, actorId: string) {
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        select: { workspaceId: true },
      },
    },
  });

  if (!existing) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }

  await prisma.$transaction(async (tx) => {
    await recordActivity(
      {
        workspaceId: existing.project.workspaceId,
        projectId: existing.projectId,
        taskId: null,
        actorId,
        action: 'TASK_DELETED',
        metadata: {
          deletedTaskId: existing.id,
          title: existing.title,
          status: existing.status,
        },
      },
      tx
    );

    await tx.task.delete({
      where: { id: existing.id },
    });
  });

  await invalidateProjectCache(existing.projectId);
  emitToWorkspace(existing.project.workspaceId, 'task:changed', {
    projectId: existing.projectId,
    taskId: existing.id,
  });

  return { message: 'Task deleted successfully' };
}
