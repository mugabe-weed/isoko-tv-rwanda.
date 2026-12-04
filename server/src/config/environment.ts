import crypto from 'node:crypto';
import { z } from 'zod';

const emptyToUndefined = (val: unknown) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

const optionalPort = (defaultPort: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).default(defaultPort));

const optionalInt = (min: number, max: number, defaultValue: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(min).max(max).default(defaultValue));

const envSchema = z.object({
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(['development', 'production', 'test']).default('development')
  ),
  PORT: optionalPort(3000),
  APP_URL: z.string().optional().default(''),
  CORS_ORIGIN: z.string().optional().default(''),

  // MySQL 8 Configuration
  MYSQL_URL: z.string().optional().default(''),
  MYSQL_HOST: z.string().optional().default(''),
  MYSQL_PORT: optionalPort(3306),
  MYSQL_USER: z.string().optional().default(''),
  MYSQL_PASSWORD: z.string().optional().default(''),
  MYSQL_DATABASE: z.string().optional().default(''),
  MYSQL_SSL: z.string().optional().default('false'),
  MYSQL_SSL_CA: z.string().optional().default(''),
  MYSQL_CONNECTION_LIMIT: optionalInt(1, 100, 10),

  // JWT & Security
  JWT_SECRET: z.string().optional().default(''),
  JWT_REFRESH_SECRET: z.string().optional().default(''),
  JWT_ACCESS_EXPIRES_IN: z.preprocess(emptyToUndefined, z.string().default('15m')),
  JWT_REFRESH_EXPIRES_IN: z.preprocess(emptyToUndefined, z.string().default('7d')),
  ADMIN_BOOTSTRAP_TOKEN: z.string().optional().default(''),

  // YouTube Data API v3 (Server-side only)
  YOUTUBE_API_KEY: z.string().optional().default(''),
  YOUTUBE_CHANNEL_HANDLE: z.preprocess(emptyToUndefined, z.string().default('@ISOKOTVRW')),
  YOUTUBE_CHANNEL_ID: z.preprocess(emptyToUndefined, z.string().default('UClQ7x0H6ihKBGmf8yxbkdBA')),
  YOUTUBE_UPLOADS_PLAYLIST_ID: z.preprocess(emptyToUndefined, z.string().default('UUlQ7x0H6ihKBGmf8yxbkdBA')),
  YOUTUBE_CACHE_TTL_MS: optionalInt(10000, 86400000, 600000),
  YOUTUBE_SYNC_INTERVAL_MS: optionalInt(0, 86400000, 900000),

  // Optional SMTP Email Delivery
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: optionalPort(587),
  SMTP_SECURE: z.string().optional().default('false'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  SMTP_FROM: z.preprocess(emptyToUndefined, z.string().default('no-reply@isokotvrwanda.rw')),
  CONTACT_RECIPIENT_EMAIL: z.string().optional().default(''),

  // Optional GA4 readiness ID
  GA4_MEASUREMENT_ID: z.string().optional().default(''),
});

const parsed = envSchema.parse(process.env);

const ephemeralAccessSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');

const corsAllowlist = new Set<string>([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
]);

if (parsed.APP_URL) {
  try {
    corsAllowlist.add(new URL(parsed.APP_URL).origin);
  } catch {
    // Ignore malformed APP_URL
  }
}

if (parsed.CORS_ORIGIN) {
  for (const origin of parsed.CORS_ORIGIN.split(',')) {
    const trimmed = origin.trim();
    if (trimmed && trimmed !== '*') {
      corsAllowlist.add(trimmed);
    }
  }
}

export const env = {
  nodeEnv: parsed.NODE_ENV,
  isProduction: parsed.NODE_ENV === 'production',
  isTest: parsed.NODE_ENV === 'test',
  port: parsed.PORT,
  appUrl: parsed.APP_URL,
  corsAllowlist: Array.from(corsAllowlist),

  mysql: {
    url: parsed.MYSQL_URL.trim(),
    host: parsed.MYSQL_HOST.trim(),
    port: parsed.MYSQL_PORT,
    user: parsed.MYSQL_USER.trim(),
    password: parsed.MYSQL_PASSWORD,
    database: parsed.MYSQL_DATABASE.trim(),
    ssl: parsed.MYSQL_SSL.toLowerCase() === 'true',
    sslCa: parsed.MYSQL_SSL_CA.trim(),
    connectionLimit: parsed.MYSQL_CONNECTION_LIMIT,
  },

  jwt: {
    accessSecret: parsed.JWT_SECRET.trim() || ephemeralAccessSecret,
    refreshSecret: parsed.JWT_REFRESH_SECRET.trim() || ephemeralRefreshSecret,
    usingEphemeralSecrets: !parsed.JWT_SECRET.trim() || !parsed.JWT_REFRESH_SECRET.trim(),
    accessExpiresIn: parsed.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: parsed.JWT_REFRESH_EXPIRES_IN,
  },
  adminBootstrapToken: parsed.ADMIN_BOOTSTRAP_TOKEN.trim(),

  youtube: {
    apiKey: parsed.YOUTUBE_API_KEY.trim(),
    channelHandle: parsed.YOUTUBE_CHANNEL_HANDLE.trim(),
    channelId: parsed.YOUTUBE_CHANNEL_ID.trim(),
    uploadsPlaylistId: parsed.YOUTUBE_UPLOADS_PLAYLIST_ID.trim(),
    cacheTtlMs: parsed.YOUTUBE_CACHE_TTL_MS,
    syncIntervalMs: parsed.YOUTUBE_SYNC_INTERVAL_MS,
  },

  smtp: {
    host: parsed.SMTP_HOST.trim(),
    port: parsed.SMTP_PORT,
    secure: parsed.SMTP_SECURE.toLowerCase() === 'true',
    user: parsed.SMTP_USER.trim(),
    pass: parsed.SMTP_PASS || parsed.SMTP_PASSWORD,
    from: parsed.SMTP_FROM.trim(),
    contactRecipient: parsed.CONTACT_RECIPIENT_EMAIL.trim(),
  },

  ga4MeasurementId: parsed.GA4_MEASUREMENT_ID.trim(),
};

export function hasMysqlConfig(): boolean {
  return Boolean(
    env.mysql.url || (env.mysql.host && env.mysql.user && env.mysql.database)
  );
}

export function hasYoutubeApiKey(): boolean {
  return Boolean(env.youtube.apiKey);
}

export function hasSmtpConfig(): boolean {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}
