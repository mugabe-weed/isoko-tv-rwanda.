import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { publicFormRateLimiter } from '../../middleware/rateLimiter.ts';
import { validate } from '../../middleware/validation.ts';
import { contactController } from './contact.controller.ts';

const router = Router();

router.post(
  '/',
  publicFormRateLimiter,
  validate({
    body: z.object({
      name: z.string().trim().min(2).max(160),
      email: z.string().trim().email().max(255),
      subject: z.string().trim().min(3).max(255),
      message: z.string().trim().min(10).max(5000),
      inquiryType: z.enum(['general', 'project', 'service', 'partnership']).optional(),
      phone: z
        .string()
        .trim()
        .max(60)
        .refine(
          (val) => val === '' || (val.replace(/\D/g, '').length >= 7 && /^[+\d\s()-]+$/.test(val)),
          { message: 'Please provide a valid phone number with at least 7 digits' }
        )
        .optional(),
      organization: z.string().trim().max(200).optional(),
      serviceSlug: z.string().trim().max(100).optional(),
      budgetRange: z.string().trim().max(120).optional(),
      timeline: z.string().trim().max(120).optional(),
      website: z.string().max(200).optional(), // Optional honeypot field
    }),
  }),
  contactController.submit
);

router.get(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  contactController.list
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z.object({
      status: z.enum(['unread', 'read', 'archived']),
    }),
  }),
  contactController.updateStatus
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  contactController.remove
);

export const contactRoutes = router;
