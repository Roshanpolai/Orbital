import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { UPLOADS_DIR } from '../middleware/upload.middleware';
import { AppError } from '../utils/appError';
import { invalidateProjectCache } from '../utils/cache';
import { recordActivity } from './activity.service';
import { createNotification } from './notification.service';
import { emitToWorkspace } from './socket.service';

export interface TaskAttachment {
  id: string;
  originalName: string;
  filename: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedById: string;
  uploadedByName: string;
  createdAt: string;
}

export async function listTaskComments(taskId: string, page = 1, limit = 50) {
  const skip = (page - 1) * limit;

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'asc' },
      skip,
      take: limit,
      include: {
        author: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    }),
    prisma.comment.count({ where: { taskId } }),
  ]);

  return {
    comments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

function extractMentionTokens(body: string): string[] {
  const matches = body.match(/@([a-zA-Z0-9._-]+)/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

export async function addTaskComment(
  taskId: string,
  authorId: string,
  authorName: string,
  body: string
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        select: {
          id: true,
          workspaceId: true,
        },
      },
    },
  });

  if (!task) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.comment.create({
      data: {
        taskId,
        authorId,
        body,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    await recordActivity(
      {
        workspaceId: task.project.workspaceId,
        projectId: task.projectId,
        taskId: task.id,
        actorId: authorId,
        action: 'TASK_COMMENT_ADDED',
        metadata: {
          title: task.title,
          commentId: created.id,
        },
      },
      tx
    );

    return created;
  });

  // Notify mentioned workspace members and task assignee/creator
  const mentionTokens = extractMentionTokens(body);
  const notifiedUserIds = new Set<string>([authorId]);

  if (mentionTokens.length > 0) {
    const workspaceMembers = await prisma.workspaceMember.findMany({
      where: { workspaceId: task.project.workspaceId },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    for (const member of workspaceMembers) {
      if (notifiedUserIds.has(member.user.id)) continue;

      const firstName = member.user.name.split(' ')[0]?.toLowerCase();
      const fullName = member.user.name.toLowerCase().replace(/\s+/g, '');
      const emailPrefix = member.user.email.split('@')[0]?.toLowerCase();

      const isMentioned = mentionTokens.some(
        (tok) =>
          tok === firstName ||
          tok === fullName ||
          tok === emailPrefix ||
          tok === member.user.email.toLowerCase()
      );

      if (isMentioned) {
        notifiedUserIds.add(member.user.id);
        await createNotification({
          userId: member.user.id,
          type: 'MENTION',
          title: 'You were mentioned',
          message: `${authorName} mentioned you in "${task.title}"`,
          entityId: task.id,
        });
      }
    }
  }

  const participants = [task.assigneeId, task.createdById].filter(
    (id): id is string => Boolean(id) && !notifiedUserIds.has(id!)
  );

  for (const participantId of Array.from(new Set(participants))) {
    notifiedUserIds.add(participantId);
    await createNotification({
      userId: participantId,
      type: 'TASK_COMMENT',
      title: 'New comment on task',
      message: `${authorName} commented on "${task.title}"`,
      entityId: task.id,
    });
  }

  await invalidateProjectCache(task.projectId);
  emitToWorkspace(task.project.workspaceId, 'comment:created', {
    projectId: task.projectId,
    taskId: task.id,
    comment,
  });
  emitToWorkspace(task.project.workspaceId, 'task:changed', {
    projectId: task.projectId,
    taskId: task.id,
  });

  return comment;
}

export async function addTaskAttachment(
  taskId: string,
  uploaderId: string,
  uploaderName: string,
  file: Express.Multer.File
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        select: { id: true, workspaceId: true },
      },
    },
  });

  if (!task) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }

  const existingAttachments = Array.isArray(task.attachments)
    ? (task.attachments as unknown as TaskAttachment[])
    : [];

  const newAttachment: TaskAttachment = {
    id: crypto.randomUUID(),
    originalName: file.originalname,
    filename: file.filename,
    mimeType: file.mimetype,
    size: file.size,
    url: `/api/tasks/${taskId}/attachments/${file.filename}`,
    uploadedById: uploaderId,
    uploadedByName: uploaderName,
    createdAt: new Date().toISOString(),
  };

  const nextAttachments = [...existingAttachments, newAttachment];

  const updatedTask = await prisma.$transaction(async (tx) => {
    const saved = await tx.task.update({
      where: { id: taskId },
      data: {
        attachments: nextAttachments as unknown as Prisma.InputJsonValue,
      },
      include: {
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
      },
    });

    await recordActivity(
      {
        workspaceId: task.project.workspaceId,
        projectId: task.projectId,
        taskId: task.id,
        actorId: uploaderId,
        action: 'TASK_ATTACHMENT_ADDED',
        metadata: {
          title: task.title,
          fileName: file.originalname,
        },
      },
      tx
    );

    return saved;
  });

  await invalidateProjectCache(task.projectId);
  emitToWorkspace(task.project.workspaceId, 'task:changed', {
    projectId: task.projectId,
    taskId: task.id,
  });

  return { attachment: newAttachment, task: updatedTask };
}

export async function getTaskAttachmentFile(taskId: string, rawFilename: string) {
  const safeFilename = path.basename(rawFilename);

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, attachments: true },
  });

  if (!task) {
    throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
  }

  const attachments = Array.isArray(task.attachments)
    ? (task.attachments as unknown as TaskAttachment[])
    : [];

  const matched = attachments.find((a) => a.filename === safeFilename);
  if (!matched) {
    throw new AppError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found on this task');
  }

  const filePath = path.resolve(UPLOADS_DIR, safeFilename);
  if (!filePath.startsWith(UPLOADS_DIR) || !fs.existsSync(filePath)) {
    throw new AppError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment file no longer exists on disk');
  }

  return {
    filePath,
    originalName: matched.originalName,
    mimeType: matched.mimeType,
  };
}
