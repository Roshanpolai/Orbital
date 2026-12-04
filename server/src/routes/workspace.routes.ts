import { Router } from 'express';
import { WorkspaceRole } from '@prisma/client';
import * as workspaceController from '../controllers/workspace.controller';
import * as projectController from '../controllers/project.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireWorkspaceRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createWorkspaceSchema,
  idParamSchema,
  inviteMemberSchema,
  memberParamsSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
  workspaceIdParamSchema,
} from '../validators/workspace.validator';

const router = Router();

const allRoles = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.PROJECT_MANAGER,
  WorkspaceRole.DEVELOPER,
  WorkspaceRole.VIEWER,
];

router.post('/', authenticate, validate({ body: createWorkspaceSchema }), workspaceController.createWorkspace);
router.get('/', authenticate, workspaceController.listWorkspaces);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  requireWorkspaceRole(allRoles),
  workspaceController.getWorkspace
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateWorkspaceSchema }),
  requireWorkspaceRole([WorkspaceRole.ADMIN]),
  workspaceController.updateWorkspace
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  requireWorkspaceRole([WorkspaceRole.ADMIN]),
  workspaceController.deleteWorkspace
);

router.get(
  '/:id/members',
  authenticate,
  validate({ params: idParamSchema }),
  requireWorkspaceRole(allRoles),
  workspaceController.listMembers
);

router.post(
  '/:id/invite',
  authenticate,
  validate({ params: idParamSchema, body: inviteMemberSchema }),
  requireWorkspaceRole([WorkspaceRole.ADMIN]),
  workspaceController.inviteMember
);

router.patch(
  '/:id/members/:userId',
  authenticate,
  validate({ params: memberParamsSchema, body: updateMemberRoleSchema }),
  requireWorkspaceRole([WorkspaceRole.ADMIN]),
  workspaceController.updateMemberRole
);

router.delete(
  '/:id/members/:userId',
  authenticate,
  validate({ params: memberParamsSchema }),
  requireWorkspaceRole([WorkspaceRole.ADMIN]),
  workspaceController.removeMember
);

router.get(
  '/:workspaceId/projects',
  authenticate,
  validate({ params: workspaceIdParamSchema }),
  requireWorkspaceRole(allRoles),
  projectController.listWorkspaceProjects
);

export default router;
