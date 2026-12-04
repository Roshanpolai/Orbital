import { WorkspaceRole } from '@prisma/client';
import { z } from 'zod';

export const workspaceIdParamSchema = z.object({
  workspaceId: z.string().uuid('Invalid workspace ID'),
});

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID'),
});

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
});

export const memberParamsSchema = z.object({
  id: z.string().uuid('Invalid workspace ID'),
  userId: z.string().uuid('Invalid user ID'),
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80),
  description: z.string().trim().max(500).nullable().optional(),
});

export const updateWorkspaceSchema = z
  .object({
    name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80).optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'Provide at least one field to update',
  });

export const inviteMemberSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  role: z.nativeEnum(WorkspaceRole).default(WorkspaceRole.DEVELOPER),
});

export const updateMemberRoleSchema = z.object({
  role: z.nativeEnum(WorkspaceRole),
});
