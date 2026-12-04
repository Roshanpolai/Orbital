import { NextFunction, Request, Response } from 'express';
import { WorkspaceRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';

function getSingleParam(value: string | string[] | undefined): string | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

async function verifyWorkspaceMembership(
  req: Request,
  workspaceId: string | undefined,
  allowedRoles: WorkspaceRole[]
) {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }

  if (!workspaceId) {
    throw new AppError(400, 'BAD_REQUEST', 'Workspace identifier is missing');
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId,
      },
    },
    select: {
      workspaceId: true,
      userId: true,
      role: true,
    },
  });

  if (!membership) {
    throw new AppError(403, 'FORBIDDEN', 'You are not a member of this workspace');
  }

  if (!allowedRoles.includes(membership.role)) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action');
  }

  req.workspaceMembership = membership;
}

/**
 * Enforces workspace membership and role on workspace-scoped routes.
 */
export function requireWorkspaceRole(allowedRoles: WorkspaceRole[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const workspaceId =
        getSingleParam(req.params.workspaceId) ||
        getSingleParam(req.params.id) ||
        (typeof req.body?.workspaceId === 'string' ? req.body.workspaceId : undefined);

      await verifyWorkspaceMembership(req, workspaceId, allowedRoles);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Resolves the workspace from a project ID (params.projectId, params.id, or body.projectId)
 * and enforces the user's workspace role.
 */
export function requireProjectRole(allowedRoles: WorkspaceRole[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const projectId =
        getSingleParam(req.params.projectId) ||
        getSingleParam(req.params.id) ||
        (typeof req.body?.projectId === 'string' ? req.body.projectId : undefined);

      if (!projectId) {
        throw new AppError(400, 'BAD_REQUEST', 'Project identifier is missing');
      }

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { workspaceId: true },
      });

      if (!project) {
        throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
      }

      await verifyWorkspaceMembership(req, project.workspaceId, allowedRoles);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Resolves the workspace from a task ID (params.taskId or params.id)
 * and enforces the user's workspace role.
 */
export function requireTaskRole(allowedRoles: WorkspaceRole[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const taskId = getSingleParam(req.params.taskId) || getSingleParam(req.params.id);

      if (!taskId) {
        throw new AppError(400, 'BAD_REQUEST', 'Task identifier is missing');
      }

      const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: {
          project: {
            select: { workspaceId: true },
          },
        },
      });

      if (!task) {
        throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
      }

      await verifyWorkspaceMembership(req, task.project.workspaceId, allowedRoles);
      next();
    } catch (error) {
      next(error);
    }
  };
}
