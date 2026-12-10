import { TaskPriority, TaskStatus } from '@prisma/client';
import { z } from 'zod';

const nullableDateSchema = z
  .string()
  .datetime({ offset: true })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
  .nullable()
  .optional();

export const createTaskSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  title: z.string().trim().min(2, 'Task title must be at least 2 characters').max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  assigneeId: z.string().uuid('Invalid assignee ID').nullable().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  position: z.number().int().min(0).optional(),
  startDate: nullableDateSchema,
  dueDate: nullableDateSchema,
  blockedByTaskId: z.string().uuid('Invalid dependency task ID').nullable().optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2, 'Task title must be at least 2 characters').max(200).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    assigneeId: z.string().uuid('Invalid assignee ID').nullable().optional(),
    priority: z.nativeEnum(TaskPriority).optional(),
    status: z.nativeEnum(TaskStatus).optional(),
    position: z.number().int().min(0).optional(),
    startDate: nullableDateSchema,
    dueDate: nullableDateSchema,
    blockedByTaskId: z.string().uuid('Invalid dependency task ID').nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const listTasksQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().uuid().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  overdue: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

export const activityQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
});

export const commentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const attachmentParamsSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
  filename: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid attachment filename'),
});
