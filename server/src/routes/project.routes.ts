import { Router } from 'express';
import { WorkspaceRole } from '@prisma/client';
import * as projectController from '../controllers/project.controller';
import * as taskController from '../controllers/task.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireProjectRole, requireWorkspaceRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validator';
import { activityQuerySchema, listTasksQuerySchema } from '../validators/task.validator';
import { idParamSchema, projectIdParamSchema } from '../validators/workspace.validator';

const router = Router();

const allRoles = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.PROJECT_MANAGER,
  WorkspaceRole.DEVELOPER,
  WorkspaceRole.VIEWER,
];
const managerRoles = [WorkspaceRole.ADMIN, WorkspaceRole.PROJECT_MANAGER];

router.post(
  '/',
  authenticate,
  validate({ body: createProjectSchema }),
  requireWorkspaceRole(managerRoles),
  projectController.createProject
);

router.get(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  requireProjectRole(allRoles),
  projectController.getProject
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateProjectSchema }),
  requireProjectRole(managerRoles),
  projectController.updateProject
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  requireProjectRole(managerRoles),
  projectController.deleteProject
);

router.get(
  '/:projectId/tasks',
  authenticate,
  validate({ params: projectIdParamSchema, query: listTasksQuerySchema }),
  requireProjectRole(allRoles),
  taskController.listProjectTasks
);

router.get(
  '/:projectId/activity',
  authenticate,
  validate({ params: projectIdParamSchema, query: activityQuerySchema }),
  requireProjectRole(allRoles),
  projectController.getProjectActivity
);

export default router;
