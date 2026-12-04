import type { NextFunction, Request, Response } from 'express';
import { analyticsService, type AnalyticsRange } from './analytics.service.ts';

function parseRange(raw: unknown): AnalyticsRange {
  if (raw === '7d' || raw === '90d') return raw;
  return '30d';
}

export const analyticsController = {
  async trackEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await analyticsService.trackEvent({
        ...req.body,
        ip: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        referrer: req.get('referer') || req.body.referrer,
      });
      res.status(201).json({ ok: true, data: { recorded: true } });
    } catch (err) {
      next(err);
    }
  },

  async overview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getOverview(parseRange(req.query.range));
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  },

  async traffic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getTraffic(parseRange(req.query.range));
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  },

  async videos(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getVideoStats(parseRange(req.query.range));
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  },

  async categories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getCategoryStats(parseRange(req.query.range));
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  },

  async devices(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getDevices(parseRange(req.query.range));
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  },
};
