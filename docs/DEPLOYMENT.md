# ISOKO TV RWANDA — Production Deployment & MySQL 8 Setup Guide

## 1. Environment Configuration
Copy `.env.example` to `.env` (or configure secrets in your hosting control panel):

- **Port & URL**: `PORT=3000`, `NODE_ENV=production`, `APP_URL=https://your-domain.rw`, `CORS_ORIGIN=https://your-domain.rw`
- **MySQL 8 / TiDB Cloud**: Set `MYSQL_HOST`, `MYSQL_PORT` (`3306` or `4000` for TiDB Cloud), `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE=isoko_tv_rwanda`, `MYSQL_SSL=true`, and `MYSQL_SSL_CA=/etc/ssl/cert.pem` (or `MYSQL_URL`). On Linux containers where `/etc/ssl/cert.pem` is absent, the server automatically falls back to `/etc/ssl/certs/ca-certificates.crt` or Node's built-in root trust store.
- **JWT Secrets**: Generate two distinct 64-char random secrets for `JWT_SECRET` and `JWT_REFRESH_SECRET` (do not reuse secrets across environments).
- **YouTube Data API v3**: Set `YOUTUBE_API_KEY` (server-side only, restrict the key in Google Cloud Console to YouTube Data API v3 + your server IP).
- **Optional SMTP**: Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `CONTACT_RECIPIENT_EMAIL` for real email forwarding and password resets.
- **Optional Bootstrap Protection**: Set `ADMIN_BOOTSTRAP_TOKEN` if deploying to a public URL before claiming the first Super Admin account.

## 2. Database Provisioning & Migrations
1. Create a MySQL 8 database with `utf8mb4_unicode_ci`:
   ```sql
   CREATE DATABASE isoko_tv_rwanda CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Install dependencies and apply schema + verified `@ISOKOTVRW` seed data:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   ```
   `db:migrate` tracks applied files in `schema_migrations` so re-running is safe and idempotent.

## 3. First-Time Super Admin Bootstrap
No default passwords are ever seeded. After starting the server:
1. Navigate to `/admin`.
2. You will see the **Initialize Super Admin Account** form (active only while `users` table count is `0`).
3. Create your `SUPER_ADMIN` account with a strong password. The bootstrap endpoint immediately locks (`409 Conflict`) afterwards.

## 4. Build & Start
```bash
npm run lint
npm test
npm run build
npm start
```
The production server serves static assets from `dist/` and mounts all `/api/*` endpoints on port `3000` (with graceful `SIGINT`/`SIGTERM` pool shutdown).
