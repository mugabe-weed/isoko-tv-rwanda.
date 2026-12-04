import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.ts';
import { authRateLimiter } from '../../middleware/rateLimiter.ts';
import { validate } from '../../middleware/validation.ts';
import { authController } from './auth.controller.ts';

const router = Router();

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');

router.get('/bootstrap-status', authController.bootstrapStatus);

router.post(
  '/bootstrap-admin',
  authRateLimiter,
  validate({
    body: z.object({
      email: z.string().email().max(255),
      fullName: z.string().trim().min(2).max(160),
      location: z.string().trim().max(120).optional(),
      password: passwordSchema,
      bootstrapToken: z.string().optional(),
    }),
  }),
  authController.bootstrapAdmin
);

router.post(
  '/register',
  authRateLimiter,
  validate({
    body: z.object({
      email: z.string().email().max(255),
      fullName: z.string().trim().min(2).max(160),
      location: z.string().trim().max(120).optional(),
      password: passwordSchema,
    }),
  }),
  authController.register
);

router.post(
  '/login',
  authRateLimiter,
  validate({
    body: z.object({
      email: z.string().email().max(255),
      password: z.string().min(1).max(128),
    }),
  }),
  authController.login
);

router.post('/refresh', authRateLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

router.post(
  '/forgot-password',
  authRateLimiter,
  validate({
    body: z.object({
      email: z.string().email().max(255),
    }),
  }),
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authRateLimiter,
  validate({
    body: z.object({
      token: z.string().min(16).max(256),
      newPassword: passwordSchema,
    }),
  }),
  authController.resetPassword
);

export const authRoutes = router;
