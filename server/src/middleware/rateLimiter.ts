import rateLimit from 'express-rate-limit';
import { env } from '../config/environment.ts';

const skipInTest = () => env.isTest && process.env.ENABLE_TEST_RATE_LIMIT !== 'true';

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => skipInTest() || req.path === '/health',
  message: {
    ok: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down and try again shortly.',
    },
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    ok: false,
    error: {
      code: 'AUTH_RATE_LIMITED',
      message: 'Too many authentication attempts. Please wait 15 minutes before retrying.',
    },
  },
});

export const interactionRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    ok: false,
    error: {
      code: 'INTERACTION_RATE_LIMITED',
      message: 'Too many community submissions in a short period. Please try again shortly.',
    },
  },
});

export const publicFormRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    ok: false,
    error: {
      code: 'FORM_RATE_LIMITED',
      message: 'Submission limit reached. Please wait a few minutes before submitting again.',
    },
  },
});

export const analyticsEventRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    ok: false,
    error: {
      code: 'ANALYTICS_RATE_LIMITED',
      message: 'Too many analytics events submitted in a short period.',
    },
  },
});
