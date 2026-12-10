import { Router } from 'express';
import { WorkspaceRole } from '@prisma/client';
import * as commentController from '../controllers/comment.controller';
import * as taskController from '../controllers/task.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireProjectRole, requireTaskRole } from '../middleware/rbac.middleware';
import { uploadSingleAttachment } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  activityQuerySchema,
  attachmentParamsSchema,
  commentsQuerySchema,
  createCommentSchema,
  createTaskSchema,
  updateTaskSchema,
} from '../validators/task.validator';
import { idParamSchema } from '../validators/workspace.validator';

const router = Router();

const allRoles = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.PROJECT_MANAGER,
  WorkspaceRole.DEVELOPER,
  WorkspaceRole.VIEWER,
];
const managerRoles = [WorkspaceRole.ADMIN, WorkspaceRole.PROJECT_MANAGER];
const contributorRoles = [
  WorkspaceRole.ADMIN,
  WorkspaceRole.PROJECT_MANAGER,
  WorkspaceRole.DEVELOPER,
];

router.post(
  '/',
  authenticate,
  validate({ body: createTaskSchema }),
  requireProjectRole(managerRoles),
  taskController.createTask
);

router.patch(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateTaskSchema }),
  requireTaskRole(contributorRoles),
  taskController.updateTask
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  requireTaskRole(managerRoles),
  taskController.deleteTask
);

router.get(
  '/:id/comments',
  authenticate,
  validate({ params: idParamSchema, query: commentsQuerySchema }),
  requireTaskRole(allRoles),
  commentController.listComments
);

router.post(
  '/:id/comments',
  authenticate,
  validate({ params: idParamSchema, body: createCommentSchema }),
  requireTaskRole(contributorRoles),
  commentController.createComment
);

router.post(
  '/:id/attachments',
  authenticate,
  validate({ params: idParamSchema }),
  requireTaskRole(contributorRoles),
  uploadSingleAttachment,
  commentController.uploadAttachment
);

router.get(
  '/:id/attachments/:filename',
  authenticate,
  validate({ params: attachmentParamsSchema }),
  requireTaskRole(allRoles),
  commentController.downloadAttachment
);

router.get(
  '/:id/activity',
  authenticate,
  validate({ params: idParamSchema, query: activityQuerySchema }),
  requireTaskRole(allRoles),
  commentController.getTaskActivity
);

export default router;
