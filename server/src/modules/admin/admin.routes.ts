import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { validate } from '../../middleware/validation.ts';
import { adminController } from './admin.controller.ts';

const router = Router();

router.get(
  '/users',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  adminController.listUsers
);

router.patch(
  '/users/:id/block',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z.object({
      blocked: z.boolean(),
    }),
  }),
  adminController.setUserBlocked
);

router.patch(
  '/users/:id/role',
  requireAuth,
  requireRole('SUPER_ADMIN'),
  validate({
    body: z.object({
      role: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR', 'VIEWER']),
    }),
  }),
  adminController.updateUserRole
);

router.get(
  '/audit-logs',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validate({
    query: z.object({
      limit: z.coerce.number().int().min(1).max(200).optional(),
    }),
  }),
  adminController.auditLogs
);

router.get(
  '/settings',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  adminController.getSettings
);

router.put(
  '/settings',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validate({
    body: z.object({
      settings: z.record(z.string(), z.string().max(1000)),
    }),
  }),
  adminController.updateSettings
);

router.get(
  '/db-diagnostics',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  adminController.dbDiagnostics
);

export const adminRoutes = router;
