import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { updateProfileSchema } from '../validators/auth.validator';

const router = Router();

router.patch('/me', authenticate, validate({ body: updateProfileSchema }), authController.updateMe);

export default router;
