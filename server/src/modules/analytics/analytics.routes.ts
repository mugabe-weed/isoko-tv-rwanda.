import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { analyticsEventRateLimiter } from '../../middleware/rateLimiter.ts';
import { validate } from '../../middleware/validation.ts';
import { analyticsController } from './analytics.controller.ts';

const router = Router();

router.post(
  '/event',
  analyticsEventRateLimiter,
  validate({
    body: z.object({
      eventType: z.enum([
        'page_view',
        'video_click',
        'watch_visit',
        'subscribe_click',
        'search_query',
        'category_visit',
        'contact_submit',
        'newsletter_subscribe',
      ]),
      path: z.string().trim().min(1).max(255),
      videoYoutubeId: z.string().trim().max(32).optional(),
      categorySlug: z.string().trim().max(80).optional(),
      searchQuery: z.string().trim().max(255).optional(),
      deviceType: z.enum(['Mobile', 'Desktop', 'Tablet']).optional(),
      referrer: z.string().trim().max(255).optional(),
    }),
  }),
  analyticsController.trackEvent
);

const analyticsStaffGuard = [
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
] as const;

router.get('/overview', ...analyticsStaffGuard, analyticsController.overview);
router.get('/traffic', ...analyticsStaffGuard, analyticsController.traffic);
router.get('/videos', ...analyticsStaffGuard, analyticsController.videos);
router.get('/categories', ...analyticsStaffGuard, analyticsController.categories);
router.get('/devices', ...analyticsStaffGuard, analyticsController.devices);

export const analyticsRoutes = router;
