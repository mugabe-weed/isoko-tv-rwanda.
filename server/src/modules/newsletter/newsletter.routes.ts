import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { publicFormRateLimiter } from '../../middleware/rateLimiter.ts';
import { validate } from '../../middleware/validation.ts';
import { newsletterController } from './newsletter.controller.ts';

const router = Router();

router.post(
  '/subscribe',
  publicFormRateLimiter,
  validate({
    body: z.object({
      email: z.string().trim().email().max(255),
      language: z.enum(['en', 'rw', 'fr']).default('en'),
      source: z.enum(['homepage', 'footer']).default('homepage'),
    }),
  }),
  newsletterController.subscribe
);

router.post(
  '/unsubscribe',
  publicFormRateLimiter,
  validate({
    body: z
      .object({
        email: z.string().trim().email().max(255).optional(),
        token: z.string().trim().min(16).max(256).optional(),
      })
      .refine((v) => Boolean(v.email || v.token), {
        message: 'Email or token is required',
      }),
  }),
  newsletterController.unsubscribe
);

router.get(
  '/subscribers',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  newsletterController.list
);

router.get(
  '/export.csv',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  newsletterController.exportCsv
);

router.delete(
  '/subscribers/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  newsletterController.remove
);

export const newsletterRoutes = router;
