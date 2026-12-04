import type { NextFunction, Request, Response } from 'express';
import { adminService } from './admin.service.ts';

export const adminController = {
  async listUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await adminService.listUsers();
      res.json({ ok: true, data: users });
    } catch (err) {
      next(err);
    }
  },

  async setUserBlocked(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await adminService.setUserBlocked(
        req.params.id,
        req.body.blocked,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: user });
    } catch (err) {
      next(err);
    }
  },

  async updateUserRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await adminService.updateUserRole(
        req.params.id,
        req.body.role,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: user });
    } catch (err) {
      next(err);
    }
  },

  async auditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 50;
      const logs = await adminService.getAuditLogs(limit);
      res.json({ ok: true, data: logs });
    } catch (err) {
      next(err);
    }
  },

  async getSettings(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await adminService.getSiteSettings();
      res.json({ ok: true, data: settings });
    } catch (err) {
      next(err);
    }
  },

  async updateSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await adminService.updateSiteSettings(
        req.body.settings,
        req.authUser!,
        req.ip
      );
      res.json({ ok: true, data: settings });
    } catch (err) {
      next(err);
    }
  },

  async dbDiagnostics(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const diagnostics = await adminService.getDatabaseDiagnostics();
      res.json({ ok: true, data: diagnostics });
    } catch (err) {
      next(err);
    }
  },
};
