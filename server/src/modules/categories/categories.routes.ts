import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { validate } from '../../middleware/validation.ts';
import { categoriesController } from './categories.controller.ts';

const router = Router();

const localizedSchema = z.object({
  en: z.string().trim().min(1).max(500),
  rw: z.string().trim().min(1).max(500),
  fr: z.string().trim().min(1).max(500),
});

router.get('/', categoriesController.list);

router.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, or hyphens')
        .min(2)
        .max(80),
      name: localizedSchema,
      description: localizedSchema,
      accentTone: z.enum(['red', 'gold']).optional(),
      sortOrder: z.number().int().min(0).max(1000).optional(),
    }),
  }),
  categoriesController.create
);

router.put(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      name: localizedSchema.partial().optional(),
      description: localizedSchema.partial().optional(),
      accentTone: z.enum(['red', 'gold']).optional(),
      sortOrder: z.number().int().min(0).max(1000).optional(),
    }),
  }),
  categoriesController.update
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  categoriesController.remove
);

export const categoriesRoutes = router;
