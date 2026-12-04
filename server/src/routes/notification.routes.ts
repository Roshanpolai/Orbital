import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { idParamSchema } from '../validators/workspace.validator';

const router = Router();

router.get('/', authenticate, notificationController.listNotifications);
router.patch('/read-all', authenticate, notificationController.markAllAsRead);
router.patch(
  '/:id/read',
  authenticate,
  validate({ params: idParamSchema }),
  notificationController.markAsRead
);

export default router;
