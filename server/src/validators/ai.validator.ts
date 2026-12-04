import { z } from 'zod';

export const aiSummarySchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
});

export const aiTaskDescriptionSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  title: z.string().trim().min(2, 'Task title must be at least 2 characters').max(200),
  context: z.string().trim().max(500).optional(),
});

export const aiPrioritizeSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
});

export const aiMeetingSummarySchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  notes: z
    .string()
    .trim()
    .min(10, 'Please provide at least 10 characters of meeting notes')
    .max(8000, 'Meeting notes must not exceed 8000 characters'),
});
