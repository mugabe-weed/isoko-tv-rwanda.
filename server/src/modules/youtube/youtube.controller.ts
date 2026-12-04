import type { NextFunction, Request, Response } from 'express';
import { youtubeService } from './youtube.service.ts';

export const youtubeController = {
  async getChannel(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await youtubeService.getChannelInfo();
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getVideos(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await youtubeService.getVideos({
        playlistId:
          typeof req.query.playlistId === 'string' ? req.query.playlistId : undefined,
        pageToken:
          typeof req.query.pageToken === 'string' ? req.query.pageToken : undefined,
        maxResults: req.query.maxResults ? Number(req.query.maxResults) : 24,
      });
      res.json({ ok: true, data: result.items, meta: { nextPageToken: result.nextPageToken, source: result.source } });
    } catch (err) {
      next(err);
    }
  },

  async getVideo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await youtubeService.getVideoById(req.params.videoId);
      res.json({ ok: true, data: result.item, meta: { source: result.source } });
    } catch (err) {
      next(err);
    }
  },

  async getPlaylists(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await youtubeService.getPlaylists();
      res.json({ ok: true, data: result.items, meta: { source: result.source } });
    } catch (err) {
      next(err);
    }
  },

  async getPlaylistVideos(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await youtubeService.getVideos({
        playlistId: req.params.playlistId,
        pageToken:
          typeof req.query.pageToken === 'string' ? req.query.pageToken : undefined,
        maxResults: req.query.maxResults ? Number(req.query.maxResults) : 24,
      });
      res.json({ ok: true, data: result.items, meta: { nextPageToken: result.nextPageToken, source: result.source } });
    } catch (err) {
      next(err);
    }
  },

  async getStatistics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const raw =
        (typeof req.query.ids === 'string' && req.query.ids) ||
        (typeof req.query.id === 'string' && req.query.id) ||
        '';
      const ids = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const result = await youtubeService.getStatistics(ids);
      res.json({ ok: true, data: result.items, meta: { source: result.source } });
    } catch (err) {
      next(err);
    }
  },

  async syncNow(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await youtubeService.syncChannelNow(req.authUser, req.ip);
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async syncStatus(_req: Request, res: Response): Promise<void> {
    res.json({ ok: true, data: youtubeService.getSyncStatus() });
  },
};
