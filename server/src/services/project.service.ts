import { ProjectStatus, WorkspaceRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { invalidateProjectCache } from '../utils/cache';

export async function listProjectsByWorkspace(workspaceId: string) {
  const projects = await prisma.project.findMany({
    where: { workspaceId },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  });

  return projects.map((project) => ({
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    description: project.description,
    status: project.status,
    taskCount: project._count.tasks,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  }));
}

export async function createProject(
  userId: string,
  input: {
    workspaceId: string;
    name: string;
    description?: string | null;
    status?: ProjectStatus;
  }
) {
  const project = await prisma.project.create({
    data: {
      workspaceId: input.workspaceId,
      name: input.name,
      description: input.description ?? null,
      status: input.status ?? ProjectStatus.ACTIVE,
      createdById: userId,
    },
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  });

  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    description: project.description,
    status: project.status,
    taskCount: project._count.tasks,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function getProjectById(projectId: string, currentUserRole: WorkspaceRole) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      workspace: {
        select: { id: true, name: true },
      },
      _count: {
        select: { tasks: true },
      },
    },
  });

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  return {
    id: project.id,
    workspaceId: project.workspaceId,
    workspaceName: project.workspace.name,
    name: project.name,
    description: project.description,
    status: project.status,
    role: currentUserRole,
    taskCount: project._count.tasks,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function updateProject(
  projectId: string,
  input: {
    name?: string;
    description?: string | null;
    status?: ProjectStatus;
  }
) {
  const data: { name?: string; description?: string | null; status?: ProjectStatus } = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.status !== undefined) data.status = input.status;

  const project = await prisma.project.update({
    where: { id: projectId },
    data,
    include: {
      _count: {
        select: { tasks: true },
      },
    },
  });

  await invalidateProjectCache(projectId);

  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    description: project.description,
    status: project.status,
    taskCount: project._count.tasks,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function deleteProject(projectId: string) {
  await prisma.project.delete({
    where: { id: projectId },
  });
  await invalidateProjectCache(projectId);
  return { message: 'Project deleted successfully' };
}
