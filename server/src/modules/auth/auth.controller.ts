import type { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus } from '../../config/database.ts';
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from '../../middleware/auth.ts';
import { UnauthorizedError } from '../../middleware/errorHandler.ts';
import { authService } from './auth.service.ts';

export const authController = {
  async bootstrapStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = await authService.getBootstrapStatus();
      const db = getDatabaseStatus();
      res.json({
        ok: true,
        data: {
          ...status,
          storageMode: db.mode,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async bootstrapAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const session = await authService.bootstrapAdmin({
        ...req.body,
        ipAddress: req.ip,
      });
      setAuthCookies(req, res, session.accessToken, session.refreshToken);
      res.status(201).json({
        ok: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const session = await authService.registerViewer(req.body);
      setAuthCookies(req, res, session.accessToken, session.refreshToken);
      res.status(201).json({
        ok: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const session = await authService.login(req.body);
      setAuthCookies(req, res, session.accessToken, session.refreshToken);
      res.json({
        ok: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token =
        (typeof req.body?.refreshToken === 'string' && req.body.refreshToken) ||
        req.cookies?.[REFRESH_COOKIE_NAME];
      if (!token) {
        throw new UnauthorizedError('Refresh token missing');
      }
      const session = await authService.refresh(token);
      setAuthCookies(req, res, session.accessToken, session.refreshToken);
      res.json({
        ok: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token =
        (typeof req.body?.refreshToken === 'string' && req.body.refreshToken) ||
        req.cookies?.[REFRESH_COOKIE_NAME];
      await authService.logout(token);
      clearAuthCookies(req, res);
      res.json({ ok: true, data: { loggedOut: true } });
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response): Promise<void> {
    res.json({
      ok: true,
      data: {
        user: req.authUser,
      },
    });
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.requestPasswordReset(req.body.email);
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.confirmPasswordReset(req.body.token, req.body.newPassword);
      res.json({ ok: true, data: { reset: true } });
    } catch (err) {
      next(err);
    }
  },
};
