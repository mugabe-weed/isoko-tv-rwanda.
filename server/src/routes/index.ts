import type { Request, Response } from 'express';
import { Router } from 'express';
import { getDatabaseStatus } from '../config/database.ts';
import { env, hasSmtpConfig, hasYoutubeApiKey } from '../config/environment.ts';
import { notFoundHandler } from '../middleware/errorHandler.ts';
import { adminRoutes } from '../modules/admin/admin.routes.ts';
import { analyticsRoutes } from '../modules/analytics/analytics.routes.ts';
import { authRoutes } from '../modules/auth/auth.routes.ts';
import { castingRoutes } from '../modules/casting/casting.routes.ts';
import { categoriesRoutes } from '../modules/categories/categories.routes.ts';
import { commentsRoutes } from '../modules/comments/comments.routes.ts';
import { communityRoutes } from '../modules/community/community.routes.ts';
import { companyRoutes } from '../modules/company/company.routes.ts';
import { contactRoutes } from '../modules/contact/contact.routes.ts';
import { mediaRoutes } from '../modules/media/media.routes.ts';
import { newsroomRoutes } from '../modules/newsroom/newsroom.routes.ts';
import { newsletterRoutes } from '../modules/newsletter/newsletter.routes.ts';
import { portfolioRoutes } from '../modules/portfolio/portfolio.routes.ts';
import { seriesRoutes } from '../modules/series/series.routes.ts';
import { serviceInquiriesRoutes } from '../modules/serviceInquiries/serviceInquiries.routes.ts';
import { servicesRoutes } from '../modules/services/services.routes.ts';
import { videosRoutes } from '../modules/videos/videos.routes.ts';
import { youtubeRoutes } from '../modules/youtube/youtube.routes.ts';
import { youtubeService } from '../modules/youtube/youtube.service.ts';

const router = Router();

export function healthHandler(_req: Request, res: Response): void {
  const db = getDatabaseStatus();
  const ytSync = youtubeService.getSyncStatus();

  res.status(200).json({
    ok: true,
    data: {
      service: 'ISOKO TV RWANDA API',
      status: 'healthy',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        configured: db.configured,
        connected: db.connected,
        mode: db.mode,
      },
      integrations: {
        youtubeApiConfigured: hasYoutubeApiKey(),
        smtpConfigured: hasSmtpConfig(),
        ga4Configured: Boolean(env.ga4MeasurementId),
        channelHandle: ytSync.channelHandle,
        channelId: ytSync.channelId,
        lastSyncedAt: ytSync.lastSyncedAt,
      },
      security: {
        jwtSecretsPersistent: !env.jwt.usingEphemeralSecrets,
        bootstrapTokenConfigured: Boolean(env.adminBootstrapToken),
      },
    },
  });
}

router.get('/health', healthHandler);

router.use('/auth', authRoutes);
router.use('/youtube', youtubeRoutes);
router.use('/videos', videosRoutes);
router.use('/categories', categoriesRoutes);
router.use('/series', seriesRoutes);
router.use('/comments', commentsRoutes);
router.use('/community', communityRoutes);
router.use('/contact', contactRoutes);
router.use('/newsletter', newsletterRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);
router.use('/company', companyRoutes);
router.use('/services', servicesRoutes);
router.use('/service-inquiries', serviceInquiriesRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/newsroom', newsroomRoutes);
router.use('/casting', castingRoutes);
router.use('/media', mediaRoutes);

router.use(notFoundHandler);

export const apiRouter = router;
