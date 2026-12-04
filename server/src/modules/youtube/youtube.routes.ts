import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { youtubeController } from './youtube.controller.ts';

const router = Router();

router.get('/channel', youtubeController.getChannel);
router.get('/videos', youtubeController.getVideos);
router.get('/videos/:videoId', youtubeController.getVideo);
router.get('/playlists', youtubeController.getPlaylists);
router.get('/playlists/:playlistId/videos', youtubeController.getPlaylistVideos);
router.get('/statistics', youtubeController.getStatistics);
router.get('/status', youtubeController.syncStatus);
router.post(
  '/sync',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  youtubeController.syncNow
);

export const youtubeRoutes = router;
