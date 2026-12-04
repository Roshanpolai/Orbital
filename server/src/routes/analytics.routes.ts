import { Router } from 'express';
import { WorkspaceRole } from '@prisma/client';
import * as analyticsController from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireProjectRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { projectIdParamSchema } from '../validators/workspace.validator';

const router = Router();

const allRoles = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.PROJECT_MANAGER,
  WorkspaceRole.DEVELOPER,
  WorkspaceRole.VIEWER,
];

router.get(
  '/:projectId',
  authenticate,
  validate({ params: projectIdParamSchema }),
  requireProjectRole(allRoles),
  analyticsController.getProjectAnalytics
);

export default router;
