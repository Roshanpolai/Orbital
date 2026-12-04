import { WorkspaceRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';
import { createNotification } from './notification.service';

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    orderBy: { joinedAt: 'asc' },
    include: {
      workspace: {
        include: {
          _count: {
            select: {
              members: true,
              projects: true,
            },
          },
        },
      },
    },
  });

  return memberships.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    description: m.workspace.description,
    ownerId: m.workspace.ownerId,
    role: m.role,
    memberCount: m.workspace._count.members,
    projectCount: m.workspace._count.projects,
    createdAt: m.workspace.createdAt,
  }));
}

export async function createWorkspace(
  userId: string,
  input: { name: string; description?: string | null }
) {
  const workspace = await prisma.$transaction(async (tx) => {
    const created = await tx.workspace.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        ownerId: userId,
      },
    });

    await tx.workspaceMember.create({
      data: {
        workspaceId: created.id,
        userId,
        role: WorkspaceRole.ADMIN,
      },
    });

    return created;
  });

  return {
    id: workspace.id,
    name: workspace.name,
    description: workspace.description,
    ownerId: workspace.ownerId,
    role: WorkspaceRole.ADMIN,
    memberCount: 1,
    projectCount: 0,
    createdAt: workspace.createdAt,
  };
}

export async function getWorkspaceById(workspaceId: string, currentUserRole: WorkspaceRole) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      members: {
        orderBy: { joinedAt: 'asc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      },
      _count: {
        select: { members: true, projects: true },
      },
    },
  });

  if (!workspace) {
    throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found');
  }

  return {
    id: workspace.id,
    name: workspace.name,
    description: workspace.description,
    ownerId: workspace.ownerId,
    role: currentUserRole,
    memberCount: workspace._count.members,
    projectCount: workspace._count.projects,
    createdAt: workspace.createdAt,
    members: workspace.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      joinedAt: m.joinedAt,
      user: m.user,
    })),
  };
}

export async function updateWorkspace(
  workspaceId: string,
  input: { name?: string; description?: string | null }
) {
  const data: { name?: string; description?: string | null } = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;

  const updated = await prisma.workspace.update({
    where: { id: workspaceId },
    data,
    include: {
      _count: {
        select: { members: true, projects: true },
      },
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    description: updated.description,
    ownerId: updated.ownerId,
    memberCount: updated._count.members,
    projectCount: updated._count.projects,
    createdAt: updated.createdAt,
  };
}

export async function deleteWorkspace(workspaceId: string) {
  await prisma.workspace.delete({
    where: { id: workspaceId },
  });
  return { message: 'Workspace deleted successfully' };
}

export async function listWorkspaceMembers(workspaceId: string) {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: { joinedAt: 'asc' },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
    },
  });

  return members.map((m) => ({
    id: m.id,
    userId: m.userId,
    role: m.role,
    joinedAt: m.joinedAt,
    user: m.user,
  }));
}

export async function inviteMember(
  workspaceId: string,
  inviterName: string,
  input: { email: string; role: WorkspaceRole }
) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true, name: true },
  });

  if (!workspace) {
    throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found');
  }

  const targetUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, name: true, email: true, avatarUrl: true },
  });

  if (!targetUser) {
    throw new AppError(
      404,
      'USER_NOT_FOUND',
      'No registered user found with that email. Ask them to sign up first.'
    );
  }

  const existing = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: targetUser.id,
      },
    },
  });

  if (existing) {
    throw new AppError(409, 'ALREADY_MEMBER', 'This user is already a member of the workspace');
  }

  const member = await prisma.workspaceMember.create({
    data: {
      workspaceId,
      userId: targetUser.id,
      role: input.role,
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
    },
  });

  await createNotification({
    userId: targetUser.id,
    type: 'WORKSPACE_INVITE',
    title: 'Added to workspace',
    message: `${inviterName} added you to "${workspace.name}" as ${input.role}`,
    entityId: workspace.id,
  });

  return {
    id: member.id,
    userId: member.userId,
    role: member.role,
    joinedAt: member.joinedAt,
    user: member.user,
  };
}

export async function updateMemberRole(
  workspaceId: string,
  targetUserId: string,
  newRole: WorkspaceRole
) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  });

  if (!workspace) {
    throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found');
  }

  const existing = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: targetUserId,
      },
    },
  });

  if (!existing) {
    throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found in this workspace');
  }

  if (workspace.ownerId === targetUserId && newRole !== WorkspaceRole.ADMIN) {
    throw new AppError(400, 'CANNOT_DEMOTE_OWNER', 'The workspace owner must remain an ADMIN');
  }

  if (existing.role === WorkspaceRole.ADMIN && newRole !== WorkspaceRole.ADMIN) {
    const adminCount = await prisma.workspaceMember.count({
      where: { workspaceId, role: WorkspaceRole.ADMIN },
    });
    if (adminCount <= 1) {
      throw new AppError(400, 'LAST_ADMIN', 'Workspace must have at least one ADMIN');
    }
  }

  const updated = await prisma.workspaceMember.update({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: targetUserId,
      },
    },
    data: { role: newRole },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
    },
  });

  return {
    id: updated.id,
    userId: updated.userId,
    role: updated.role,
    joinedAt: updated.joinedAt,
    user: updated.user,
  };
}

export async function removeMember(workspaceId: string, targetUserId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  });

  if (!workspace) {
    throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found');
  }

  if (workspace.ownerId === targetUserId) {
    throw new AppError(400, 'CANNOT_REMOVE_OWNER', 'The workspace owner cannot be removed');
  }

  const existing = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: targetUserId,
      },
    },
  });

  if (!existing) {
    throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found in this workspace');
  }

  if (existing.role === WorkspaceRole.ADMIN) {
    const adminCount = await prisma.workspaceMember.count({
      where: { workspaceId, role: WorkspaceRole.ADMIN },
    });
    if (adminCount <= 1) {
      throw new AppError(400, 'LAST_ADMIN', 'Cannot remove the last ADMIN from the workspace');
    }
  }

  await prisma.workspaceMember.delete({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: targetUserId,
      },
    },
  });

  return { message: 'Member removed from workspace' };
}
