import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { interactionRateLimiter } from '../../middleware/rateLimiter.ts';
import { validate } from '../../middleware/validation.ts';
import { communityController } from './community.controller.ts';

const router = Router();

router.get(
  '/posts',
  optionalAuth,
  validate({
    query: z.object({
      categorySlug: z.string().trim().max(80).optional(),
      status: z.enum(['approved', 'pending', 'flagged', 'rejected']).optional(),
      includeAll: z.enum(['true', 'false']).optional(),
      page: z.coerce.number().int().min(1).max(1000).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    }),
  }),
  communityController.listPosts
);

router.post(
  '/posts',
  requireAuth,
  interactionRateLimiter,
  validate({
    body: z.object({
      title: z.string().trim().min(3).max(255),
      content: z.string().trim().min(5).max(4000),
      categorySlug: z.string().trim().min(2).max(80).default('entertainment'),
      authorLocation: z.string().trim().max(120).optional(),
    }),
  }),
  communityController.createPost
);

router.post(
  '/posts/:id/like',
  requireAuth,
  interactionRateLimiter,
  communityController.toggleLike
);

router.patch(
  '/posts/:id/status',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z.object({
      status: z.enum(['approved', 'pending', 'flagged', 'rejected']),
    }),
  }),
  communityController.moderatePost
);

router.delete('/posts/:id', requireAuth, communityController.deletePost);

export const communityRoutes = router;
