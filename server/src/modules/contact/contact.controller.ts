import type { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus } from '../../config/database.ts';
import { contactService } from './contact.service.ts';

export const contactController = {
  async submit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (typeof req.body?.website === 'string' && req.body.website.trim().length > 0) {
        res.status(200).json({
          ok: true,
          data: { ignored: true },
        });
        return;
      }
      const saved = await contactService.submitMessage(req.body);
      res.status(201).json({
        ok: true,
        data: saved,
        meta: {
          storageMode: getDatabaseStatus().mode,
          emailDelivery: saved.emailDeliveryStatus,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await contactService.listMessages({
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
      });
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await contactService.updateMessageStatus(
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
      await contactService.deleteMessage(req.params.id, req.authUser!, req.ip);
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
};
