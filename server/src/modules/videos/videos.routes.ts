import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { validate } from '../../middleware/validation.ts';
import { videosController } from './videos.controller.ts';

const router = Router();

const youtubeIdSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{11}$/, 'YouTube video ID must be 11 characters');

router.get('/', optionalAuth, videosController.list);
router.get('/:id', optionalAuth, videosController.getOne);

router.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      youtubeId: youtubeIdSchema,
      title: z.string().trim().min(3).max(500),
      description: z.string().trim().max(4000).optional().default(''),
      publishedAt: z.string().datetime().optional(),
      duration: z.string().trim().min(1).max(24).optional().default('10:00'),
      thumbnailUrl: z.string().url().optional(),
      categorySlug: z.string().trim().min(2).max(80),
      secondaryCategorySlug: z.string().trim().min(2).max(80).optional(),
      playlistId: z.string().trim().max(64).optional(),
      playlistTitle: z.string().trim().max(255).optional(),
      isFeatured: z.boolean().optional(),
      isTrending: z.boolean().optional(),
      isPublished: z.boolean().optional(),
      verifiedOfficial: z.boolean().optional(),
    }),
  }),
  videosController.create
);

const updateSchema = z.object({
  editorialTitle: z.string().trim().max(500).nullable().optional(),
  editorialDescription: z.string().trim().max(4000).nullable().optional(),
  categorySlug: z.string().trim().min(2).max(80).optional(),
  secondaryCategorySlug: z.string().trim().min(2).max(80).nullable().optional(),
  duration: z.string().trim().min(1).max(24).optional(),
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  playlistId: z.string().trim().max(64).nullable().optional(),
  playlistTitle: z.string().trim().max(255).nullable().optional(),
});

router.put(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: updateSchema }),
  videosController.update
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: updateSchema }),
  videosController.update
);

router.patch(
  '/:id/featured',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  videosController.toggleFeatured
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  videosController.remove
);

export const videosRoutes = router;
