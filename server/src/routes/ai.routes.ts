import { Router } from 'express';
import { WorkspaceRole } from '@prisma/client';
import * as aiController from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth.middleware';
import { createUserRateLimiter } from '../middleware/rateLimit.middleware';
import { requireProjectRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  aiMeetingSummarySchema,
  aiPrioritizeSchema,
  aiSummarySchema,
  aiTaskDescriptionSchema,
} from '../validators/ai.validator';

const router = Router();

const aiAllowedRoles = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.PROJECT_MANAGER,
  WorkspaceRole.DEVELOPER,
];

const aiRateLimiter = createUserRateLimiter({
  keyPrefix: 'ai',
  maxRequests: 15,
  windowSeconds: 60,
});

router.post(
  '/summary',
  authenticate,
  aiRateLimiter,
  validate({ body: aiSummarySchema }),
  requireProjectRole(aiAllowedRoles),
  aiController.projectSummary
);

router.post(
  '/task-description',
  authenticate,
  aiRateLimiter,
  validate({ body: aiTaskDescriptionSchema }),
  requireProjectRole(aiAllowedRoles),
  aiController.taskDescription
);

router.post(
  '/prioritize',
  authenticate,
  aiRateLimiter,
  validate({ body: aiPrioritizeSchema }),
  requireProjectRole(aiAllowedRoles),
  aiController.prioritize
);

router.post(
  '/meeting-summary',
  authenticate,
  aiRateLimiter,
  validate({ body: aiMeetingSummarySchema }),
  requireProjectRole(aiAllowedRoles),
  aiController.meetingSummary
);

export default router;
