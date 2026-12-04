# ISOKO TV RWANDA — Full-Stack Digital Media Platform

Official digital television, entertainment, news, culture, and storytelling platform for **ISOKO TV RWANDA** ([youtube.com/@ISOKOTVRW](https://www.youtube.com/@ISOKOTVRW)).

## Architecture
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router, Recharts, i18next (`EN` / `RW` / `FR`)
- **Backend**: Node.js, Express, TypeScript (`server/` + `server.ts` entrypoint on port `3000`)
- **Database**: MySQL 8 (`mysql2/promise` connection pool, parameterized SQL, normalized migrations in `server/migrations/`) with automatic verified-catalog preview fallback when MySQL is unconfigured
- **Security & Auth**: JWT access/refresh tokens, `bcryptjs` hashing, HTTP-only iframe-compatible cookies + memory token, CSRF origin/header guards, RBAC (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, `MODERATOR`, `VIEWER`), Helmet, CORS allowlist, Zod validation, `express-rate-limit`
- **YouTube Integration**: Server-side YouTube Data API v3 proxy (`/api/youtube/*`) with TTL caching, channel verification (`UClQ7x0H6ihKBGmf8yxbkdBA`), and metadata sync preserving all 18 verified `@ISOKOTVRW` videos

## Development & Verification Commands
```bash
npm run dev         # Starts Express + Vite dev middleware on port 3000
npm run lint        # Type-checks frontend (tsconfig.json) and backend (server/tsconfig.json)
npm test            # Runs automated backend API & security tests (node:test + supertest)
npm run build       # Builds production React bundle into dist/
npm run db:migrate  # Applies MySQL 8 migrations (requires MYSQL_* env vars)
npm run db:seed     # Seeds roles, categories, and verified @ISOKOTVRW catalog
npm start           # Runs production server (dist/ + /api/*)
```

See `docs/API.md` and `docs/DEPLOYMENT.md` for endpoint documentation and MySQL 8 setup.
