import type { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus } from '../../config/database.ts';
import { newsletterService } from './newsletter.service.ts';

export const newsletterController = {
  async subscribe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await newsletterService.subscribe(req.body);
      res.status(result.duplicate ? 200 : 201).json({
        ok: true,
        data: result.subscriber,
        meta: {
          duplicate: result.duplicate,
          storageMode: getDatabaseStatus().mode,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async unsubscribe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await newsletterService.unsubscribe(req.body);
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await newsletterService.listSubscribers();
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  },

  async exportCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const csv = await newsletterService.exportCsv(req.authUser!, req.ip);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="isoko-tv-rwanda-subscribers.csv"'
      );
      res.send(csv);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await newsletterService.removeSubscriber(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
};
