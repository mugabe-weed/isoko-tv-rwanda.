import type { NextFunction, Request, Response } from 'express';
import { seriesService } from './series.service.ts';

function isEditor(req: Request): boolean {
  return Boolean(
    req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(r))
  );
}

export const seriesController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await seriesService.listSeries(
        req.query.includeUnpublished === 'true' && isEditor(req)
      );
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await seriesService.getSeries(req.params.id, isEditor(req));
      res.json({ ok: true, data: item });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await seriesService.createSeries(req.body, req.authUser!, req.ip);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await seriesService.updateSeries(
        req.params.id,
        req.body,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await seriesService.deleteSeries(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },

  async addEpisode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await seriesService.addEpisode(
        req.params.id,
        req.body.videoId,
        req.body.episodeNumber,
        req.authUser!,
        req.ip
      );
      res.status(201).json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  },

  async removeEpisode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await seriesService.removeEpisode(
        req.params.id,
        req.params.videoId,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  },
};
