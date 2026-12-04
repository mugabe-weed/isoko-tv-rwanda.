import type { NextFunction, Request, Response } from 'express';
import { commentsService } from './comments.service.ts';

function isModerator(req: Request): boolean {
  return Boolean(
    req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(r))
  );
}

export const commentsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await commentsService.listComments({
        videoId: typeof req.query.videoId === 'string' ? req.query.videoId : undefined,
        categorySlug:
          typeof req.query.categorySlug === 'string' ? req.query.categorySlug : undefined,
        includeAll: req.query.includeAll === 'true' && isModerator(req),
        viewerUserId: req.authUser?.id,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 100,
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

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await commentsService.createComment(req.body, req.authUser!);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      next(err);
    }
  },

  async toggleLike(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await commentsService.toggleLike(req.params.id, req.authUser!);
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async report(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await commentsService.reportComment(
        req.params.id,
        req.body.reason,
        req.authUser!
      );
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async moderate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await commentsService.moderateComment(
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

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await commentsService.deleteComment(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
};
