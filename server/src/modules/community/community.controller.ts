import type { NextFunction, Request, Response } from 'express';
import type { CommunityPostRecord } from '../../types/index.ts';
import { communityService } from './community.service.ts';

function isModerator(req: Request): boolean {
  return Boolean(
    req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(r))
  );
}

export const communityController = {
  async listPosts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validStatuses = new Set(['approved', 'pending', 'flagged', 'rejected']);
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : undefined;
      const status =
        rawStatus && validStatuses.has(rawStatus)
          ? (rawStatus as CommunityPostRecord['status'])
          : undefined;

      const result = await communityService.listPosts({
        categorySlug:
          typeof req.query.categorySlug === 'string' ? req.query.categorySlug : undefined,
        status,
        includeAll: req.query.includeAll === 'true' && isModerator(req),
        viewerUserId: req.authUser?.id,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });

      res.json({
        ok: true,
        data: result.items,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async createPost(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await communityService.createPost(req.body, req.authUser!);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      next(err);
    }
  },

  async toggleLike(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await communityService.toggleLike(req.params.id, req.authUser!);
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async moderatePost(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await communityService.moderatePost(
        req.params.id,
        req.body.status,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  },

  async deletePost(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await communityService.deletePost(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
};
