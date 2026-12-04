import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { interactionRateLimiter } from '../../middleware/rateLimiter.ts';
import { validate } from '../../middleware/validation.ts';
import { commentsController } from './comments.controller.ts';

const router = Router();

router.get('/', optionalAuth, commentsController.list);

router.post(
  '/',
  requireAuth,
  interactionRateLimiter,
  validate({
    body: z.object({
      videoId: z.string().trim().min(1).max(64).optional(),
      parentId: z.string().trim().min(1).max(64).optional(),
      categorySlug: z.string().trim().min(2).max(80).default('entertainment'),
      authorLocation: z.string().trim().max(120).optional(),
      content: z.string().trim().min(2).max(2000),
    }),
  }),
  commentsController.create
);

router.post(
  '/:id/like',
  requireAuth,
  interactionRateLimiter,
  commentsController.toggleLike
);

router.post(
  '/:id/report',
  requireAuth,
  interactionRateLimiter,
  validate({
    body: z.object({
      reason: z.string().trim().min(3).max(500).default('Reported by community member'),
    }),
  }),
  commentsController.report
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z.object({
      status: z.enum(['approved', 'pending', 'flagged', 'rejected']),
    }),
  }),
  commentsController.moderate
);

router.delete('/:id', requireAuth, commentsController.remove);

export const commentsRoutes = router;
