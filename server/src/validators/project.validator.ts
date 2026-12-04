import { ProjectStatus } from '@prisma/client';
import { z } from 'zod';

export const createProjectSchema = z.object({
  workspaceId: z.string().uuid('Invalid workspace ID'),
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100),
  description: z.string().trim().max(1000).nullable().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    status: z.nativeEnum(ProjectStatus).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined || data.description !== undefined || data.status !== undefined,
    { message: 'Provide at least one field to update' }
  );
