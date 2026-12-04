import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { validate } from '../../middleware/validation.ts';
import { seriesController } from './series.controller.ts';

const router = Router();

const localizedSchema = z.object({
  en: z.string().trim().min(1).max(2000),
  rw: z.string().trim().min(1).max(2000),
  fr: z.string().trim().min(1).max(2000),
});

router.get('/', optionalAuth, seriesController.list);
router.get('/:id', optionalAuth, seriesController.getOne);

router.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/)
        .min(2)
        .max(100),
      youtubePlaylistId: z.string().trim().min(4).max(64),
      title: z.string().trim().min(2).max(255),
      description: localizedSchema,
      thumbnailUrl: z.string().url().optional(),
      categorySlug: z.string().trim().min(2).max(80).default('entertainment'),
      isOfficialPlaylist: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
      isPublished: z.boolean().optional(),
    }),
  }),
  seriesController.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      title: z.string().trim().min(2).max(255).optional(),
      youtubePlaylistId: z.string().trim().min(4).max(64).optional(),
      description: localizedSchema.optional(),
      thumbnailUrl: z.string().url().optional(),
      categorySlug: z.string().trim().min(2).max(80).optional(),
      isFeatured: z.boolean().optional(),
      isPublished: z.boolean().optional(),
    }),
  }),
  seriesController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  seriesController.remove
);

router.post(
  '/:id/episodes',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      videoId: z.string().trim().min(1).max(64),
      episodeNumber: z.number().int().min(1).max(10000),
    }),
  }),
  seriesController.addEpisode
);

router.delete(
  '/:id/episodes/:videoId',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  seriesController.removeEpisode
);

export const seriesRoutes = router;
