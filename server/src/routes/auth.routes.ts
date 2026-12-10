import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { createIpRateLimiter } from '../middleware/rateLimit.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validator';

const router = Router();

const authAttemptLimiter = createIpRateLimiter({
  keyPrefix: 'auth_attempt',
  maxRequests: 30,
  windowSeconds: 15 * 60,
  message: 'Too many authentication attempts. Please try again later.',
});

const passwordResetLimiter = createIpRateLimiter({
  keyPrefix: 'auth_reset',
  maxRequests: 15,
  windowSeconds: 15 * 60,
  message: 'Too many password reset requests. Please try again later.',
});

router.post(
  '/register',
  authAttemptLimiter,
  validate({ body: registerSchema }),
  authController.register
);
router.post('/login', authAttemptLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', authController.logout);
router.post('/refresh', authController.refresh);
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);
router.get('/me', authenticate, authController.getMe);

// Google OAuth 2.0 routes
router.get('/providers', authController.getAuthProviders);
router.get('/google', authController.googleAuthRedirect);
router.get('/google/callback', authController.googleAuthCallback);

export default router;
