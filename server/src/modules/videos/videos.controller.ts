import type { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus } from '../../config/database.ts';
import { videosService } from './videos.service.ts';

function canViewUnpublished(req: Request): boolean {
  return Boolean(
    req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(r))
  );
}

export const videosController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query;
      const includeUnpublished =
        q.includeUnpublished === 'true' && canViewUnpublished(req);

      const page = q.page && Number.isFinite(Number(q.page)) ? Math.max(1, Math.floor(Number(q.page))) : 1;
      const limit =
        q.limit && Number.isFinite(Number(q.limit))
          ? Math.min(100, Math.max(1, Math.floor(Number(q.limit))))
          : 50;

      const result = await videosService.listVideos({
        category: typeof q.category === 'string' ? q.category : undefined,
        search: typeof q.search === 'string' ? q.search : undefined,
        featured:
          q.featured === 'true' ? true : q.featured === 'false' ? false : undefined,
        trending:
          q.trending === 'true' ? true : q.trending === 'false' ? false : undefined,
        playlistId: typeof q.playlistId === 'string' ? q.playlistId : undefined,
        sort:
          q.sort === 'featured' || q.sort === 'duration' ? q.sort : 'latest',
        includeUnpublished,
        page,
        limit,
      });

      res.json({
        ok: true,
        data: result.items,
        meta: {
          total: result.total,
          page,
          limit,
          storageMode: getDatabaseStatus().mode,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const video = await videosService.getVideo(
        req.params.id,
        canViewUnpublished(req)
      );
      res.json({ ok: true, data: video });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const video = await videosService.createVideo(req.body, req.authUser!, req.ip);
      res.status(201).json({ ok: true, data: video });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const video = await videosService.updateVideo(
        req.params.id,
        req.body,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: video });
    } catch (err) {
      next(err);
    }
  },

  async toggleFeatured(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const video = await videosService.toggleFeatured(
        req.params.id,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: video });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await videosService.deleteVideo(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
};
