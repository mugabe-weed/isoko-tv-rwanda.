import type { NextFunction, Request, Response } from 'express';
import { categoriesService } from './categories.service.ts';

export const categoriesController = {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await categoriesService.listCategories();
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await categoriesService.createCategory(req.body, req.authUser!, req.ip);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await categoriesService.updateCategory(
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
      await categoriesService.deleteCategory(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
};
