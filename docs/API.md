# ISOKO TV RWANDA — REST API Reference

Base URL: `/api`
Standard Response Envelope:
- Success: `{ "ok": true, "data": ..., "meta": ... }`
- Error: `{ "ok": false, "error": { "code": "...", "message": "...", "details": ... } }`

## Health
- `GET /api/health` — Returns service health, MySQL readiness (`mysql` vs `preview_memory`), YouTube Data API v3 config state, and SMTP state.

## Authentication & RBAC (`/api/auth`)
- `GET /api/auth/bootstrap-status` — Returns `{ needsBootstrap: boolean, storageMode }`.
- `POST /api/auth/bootstrap-admin` — Creates the initial `SUPER_ADMIN` account when zero users exist (`409` once claimed).
- `POST /api/auth/register` — Public viewer signup (`VIEWER` role).
- `POST /api/auth/login` — Issues short-lived JWT + HTTP-only refresh cookie.
- `POST /api/auth/refresh` — Rotates refresh token and issues new access token.
- `POST /api/auth/logout` — Revokes refresh token and clears auth cookies.
- `GET /api/auth/me` — Returns authenticated user profile, roles, and permissions.
- `POST /api/auth/forgot-password` / `POST /api/auth/reset-password` — Tokenized password reset flow (SMTP delivered when configured).

## YouTube Proxy (`/api/youtube`)
- `GET /api/youtube/channel` — Channel info for `@ISOKOTVRW` (`UClQ7x0H6ihKBGmf8yxbkdBA`).
- `GET /api/youtube/videos?playlistId=&pageToken=&maxResults=` — Official uploads/playlist items.
- `GET /api/youtube/videos/:videoId` — Single video details (validated 11-char ID).
- `GET /api/youtube/playlists` — Official channel playlists (`ISOKO COMEDY`, `ISOKO V`).
- `GET /api/youtube/playlists/:playlistId/videos` — Playlist videos.
- `GET /api/youtube/statistics?ids=...` — Live stats when `YOUTUBE_API_KEY` is configured.
- `POST /api/youtube/sync` *(SUPER_ADMIN, ADMIN, EDITOR)* — Triggers manual metadata/stats sync.

## Editorial Catalog (`/api/videos`, `/api/categories`, `/api/series`)
- `GET /api/videos`, `GET /api/videos/:id`
- `POST /api/videos`, `PUT /api/videos/:id`, `PATCH /api/videos/:id`, `PATCH /api/videos/:id/featured` *(EDITOR+)*
- `DELETE /api/videos/:id` *(ADMIN+)*
- `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- `GET /api/series`, `GET /api/series/:id`, `POST /api/series`, `PUT /api/series/:id`, `DELETE /api/series/:id`, `POST /api/series/:id/episodes`, `DELETE /api/series/:id/episodes/:videoId`

## Community Comments (`/api/comments`)
- `GET /api/comments?videoId=&categorySlug=&includeAll=`
- `POST /api/comments` *(Authenticated)* — Create comment or reply (`parentId`).
- `POST /api/comments/:id/like` *(Authenticated)* — Toggle like/unlike.
- `POST /api/comments/:id/report` *(Authenticated)* — Report comment (auto-flags at 3 unique reports).
- `PATCH /api/comments/:id/status` *(MODERATOR+)* — Set `approved | pending | flagged | rejected`.
- `DELETE /api/comments/:id` *(Owner or MODERATOR+)*

## Contact & Newsletter (`/api/contact`, `/api/newsletter`)
- `POST /api/contact` — Saves message and forwards via SMTP if configured.
- `GET /api/contact?status=&q=`, `PATCH /api/contact/:id/status`, `DELETE /api/contact/:id` *(MODERATOR+/ADMIN+)*
- `POST /api/newsletter/subscribe` — Saves email with duplicate detection.
- `POST /api/newsletter/unsubscribe` — Unsubscribes by email or token.
- `GET /api/newsletter/subscribers`, `GET /api/newsletter/export.csv`, `DELETE /api/newsletter/subscribers/:id` *(ADMIN+)*

## First-Party Analytics (`/api/analytics`)
- `POST /api/analytics/event` — Records privacy-safe session-hashed event (`page_view`, `video_click`, `watch_visit`, `subscribe_click`, `search_query`, `category_visit`, `contact_submit`, `newsletter_subscribe`).
- `GET /api/analytics/overview|traffic|videos|categories|devices?range=7d|30d|90d`

## Administration (`/api/admin`)
- `GET /api/admin/users`, `PATCH /api/admin/users/:id/block`, `PATCH /api/admin/users/:id/role`, `GET /api/admin/audit-logs`, `GET /api/admin/settings`, `PUT /api/admin/settings`
