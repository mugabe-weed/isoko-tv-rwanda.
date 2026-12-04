import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { createApp } from '../src/app.ts';
import { getDatabaseStatus, resolveMysqlSslOptions } from '../src/config/database.ts';
import { parseSqlStatements } from '../src/db/migrate.ts';
import { authRepository } from '../src/modules/auth/auth.repository.ts';
import { OFFICIAL_VIDEOS } from '../../src/data/officialVideos.ts';
import { previewStore } from '../src/services/previewStore.ts';
import { sha256, toSafeCsvCell } from '../src/utils/crypto.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = createApp();

describe('ISOKO TV RWANDA Full-Stack Backend API', () => {
  beforeEach(() => {
    previewStore.reset();
  });

  it('serves /api/health, /health, and /healthz with official channel metadata and no leaked secrets', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.data.service, 'ISOKO TV RWANDA API');
    assert.equal(res.body.data.integrations.channelHandle, '@ISOKOTVRW');
    assert.equal(res.body.data.integrations.channelId, 'UClQ7x0H6ihKBGmf8yxbkdBA');
    const serialized = JSON.stringify(res.body);
    assert.equal(serialized.includes('MYSQL_PASSWORD'), false);
    assert.equal(serialized.includes('JWT_SECRET'), false);

    const rootHealth = await request(app).get('/health').expect(200);
    assert.equal(rootHealth.body.ok, true);
    assert.equal(rootHealth.body.data.status, 'healthy');

    const rootHealthz = await request(app).get('/healthz').expect(200);
    assert.equal(rootHealthz.body.ok, true);
  });

  it('handles first-run admin bootstrap, duplicate bootstrap 409, login, refresh, and logout', async () => {
    const status1 = await request(app).get('/api/auth/bootstrap-status').expect(200);
    assert.equal(status1.body.data.needsBootstrap, true);

    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'admin@isokotvrwanda.rw',
        fullName: 'ISOKO Super Admin',
        location: 'Kigali, Rwanda',
        password: 'StrongPassword123!',
      })
      .expect(201);

    assert.equal(bootRes.body.data.user.roles[0], 'SUPER_ADMIN');
    assert.ok(bootRes.body.data.accessToken);
    assert.equal(bootRes.body.data.user.passwordHash, undefined);

    const status2 = await request(app).get('/api/auth/bootstrap-status').expect(200);
    assert.equal(status2.body.data.needsBootstrap, false);

    // Second bootstrap attempt must fail with 409 Conflict
    await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'attacker@example.com',
        fullName: 'Attacker',
        password: 'StrongPassword123!',
      })
      .expect(409);

    // Login with wrong password returns 401
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@isokotvrwanda.rw', password: 'WrongPassword1' })
      .expect(401);

    // Login with valid credentials works and sets cookies
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@isokotvrwanda.rw', password: 'StrongPassword123!' })
      .expect(200);
    assert.ok(loginRes.body.data.accessToken);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
      .expect(200);
    assert.equal(meRes.body.data.user.email, 'admin@isokotvrwanda.rw');

    // Cookie-based refresh works
    const cookies = loginRes.headers['set-cookie'];
    assert.ok(cookies);
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookies)
      .set('X-Requested-With', 'XMLHttpRequest')
      .expect(200);
    assert.ok(refreshRes.body.data.accessToken);

    await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookies)
      .expect(200);
  });

  it('enforces RBAC: blocks unauthenticated 401 and VIEWER 403 on admin endpoints', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'super@isokotvrwanda.rw',
        fullName: 'Super Admin',
        password: 'StrongPassword123!',
      })
      .expect(201);

    const viewerReg = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'viewer@example.com',
        fullName: 'Kigali Viewer',
        password: 'ViewerPassword123!',
      })
      .expect(201);
    assert.deepEqual(viewerReg.body.data.user.roles, ['VIEWER']);

    const viewerToken = viewerReg.body.data.accessToken;

    await request(app)
      .post('/api/videos')
      .send({ youtubeId: 'abc12345678', title: 'Test', categorySlug: 'news' })
      .expect(401);

    await request(app)
      .post('/api/videos')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ youtubeId: 'abc12345678', title: 'Test', categorySlug: 'news' })
      .expect(403);

    await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);

    await request(app)
      .get('/api/contact')
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);

    await request(app).get('/api/admin/db-diagnostics').expect(401);

    await request(app)
      .get('/api/admin/db-diagnostics')
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);

    const diagRes = await request(app)
      .get('/api/admin/db-diagnostics')
      .set('Authorization', `Bearer ${bootRes.body.data.accessToken}`)
      .expect(200);
    assert.equal(diagRes.body.ok, true);
    assert.equal(diagRes.body.data.mode, 'preview_memory');
    assert.equal('migrations' in diagRes.body.data, true);
    assert.equal('catalogCounts' in diagRes.body.data, true);
    assert.equal('password' in diagRes.body.data, false);
    assert.equal('host' in diagRes.body.data, false);
  });

  it('serves verified @ISOKOTVRW YouTube catalog and supports admin Video/Category/Series CRUD', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'editor@isokotvrwanda.rw',
        fullName: 'Studio Editor',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    // Preserves all 18 verified official videos
    const listRes = await request(app).get('/api/videos?limit=50').expect(200);
    assert.equal(listRes.body.data.length, OFFICIAL_VIDEOS.length);

    // YouTube proxy endpoints
    const ytChannel = await request(app).get('/api/youtube/channel').expect(200);
    assert.equal(ytChannel.body.data.channelId, 'UClQ7x0H6ihKBGmf8yxbkdBA');

    await request(app).get('/api/youtube/videos/bad-id').expect(400);

    const ytSync = await request(app)
      .post('/api/youtube/sync')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(ytSync.body.data.mode, 'verified_catalog');

    // Create Video
    const createdVid = await request(app)
      .post('/api/videos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        youtubeId: 'xY9zAbCdEf1',
        title: 'ISOKO Special Feature',
        description: 'Special report coverage',
        duration: '11:20',
        categorySlug: 'news',
      })
      .expect(201);

    // Feature toggle
    const featRes = await request(app)
      .patch(`/api/videos/${createdVid.body.data.id}/featured`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(featRes.body.data.isFeatured, true);

    // Create Category
    const createdCat = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug: 'podcasts',
        name: { en: 'Podcasts', rw: 'Ibiganiro by’Amajwi', fr: 'Podcasts' },
        description: { en: 'Audio talks', rw: 'Ibiganiro', fr: 'Discussions' },
      })
      .expect(201);
    assert.equal(createdCat.body.data.slug, 'podcasts');

    // Create Series
    const createdSeries = await request(app)
      .post('/api/series')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug: 'kigali-nights',
        youtubePlaylistId: 'PLLnY8o2sYX4A',
        title: 'Kigali Nights',
        description: { en: 'Night show', rw: 'Ikiganiro', fr: 'Émission' },
      })
      .expect(201);
    assert.equal(createdSeries.body.data.slug, 'kigali-nights');

    // Audit log recorded
    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.ok(auditRes.body.data.length >= 4);

    // Delete Video
    await request(app)
      .delete(`/api/videos/${createdVid.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('supports authenticated comments, replies, likes, reporting, moderation, and user blocking', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'mod@isokotvrwanda.rw',
        fullName: 'Moderator',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    const u1 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'u1@example.com', fullName: 'Aline', password: 'Password123!' })
      .expect(201);
    const u1Token = u1.body.data.accessToken;

    // Unauthenticated comment rejected
    await request(app)
      .post('/api/comments')
      .send({ categorySlug: 'entertainment', content: 'Hello' })
      .expect(401);

    // Create comment
    const cRes = await request(app)
      .post('/api/comments')
      .set('Authorization', `Bearer ${u1Token}`)
      .send({
        videoId: 'SZF3De5mFDE',
        categorySlug: 'interviews',
        content: 'Great birthday interview with Manzere and Kampire!',
      })
      .expect(201);
    const commentId = cRes.body.data.id;

    // Reply
    await request(app)
      .post('/api/comments')
      .set('Authorization', `Bearer ${u1Token}`)
      .send({
        videoId: 'SZF3De5mFDE',
        parentId: commentId,
        categorySlug: 'interviews',
        content: 'Agreed, very funny episode!',
      })
      .expect(201);

    // Toggle like
    const like1 = await request(app)
      .post(`/api/comments/${commentId}/like`)
      .set('Authorization', `Bearer ${u1Token}`)
      .expect(200);
    assert.equal(like1.body.data.likesCount, 1);
    assert.equal(like1.body.data.liked, true);

    const like2 = await request(app)
      .post(`/api/comments/${commentId}/like`)
      .set('Authorization', `Bearer ${u1Token}`)
      .expect(200);
    assert.equal(like2.body.data.likesCount, 0);

    // Moderator status change
    const modRes = await request(app)
      .patch(`/api/comments/${commentId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'flagged' })
      .expect(200);
    assert.equal(modRes.body.data.status, 'flagged');

    // Public list excludes flagged comment
    const publicList = await request(app).get('/api/comments').expect(200);
    assert.equal(
      publicList.body.data.some((c: { id: string }) => c.id === commentId),
      false
    );

    // Block abusive user
    await request(app)
      .patch(`/api/admin/users/${u1.body.data.user.id}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ blocked: true })
      .expect(200);

    // Blocked user cannot post
    await request(app)
      .post('/api/comments')
      .set('Authorization', `Bearer ${u1Token}`)
      .send({ categorySlug: 'news', content: 'Trying while blocked' })
      .expect(403);
  });

  it('handles contact submissions, newsletter subscribe/duplicate/unsubscribe, formula-safe CSV export, and analytics', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'owner@isokotvrwanda.rw',
        fullName: 'Owner',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    // Contact validation error (400)
    await request(app)
      .post('/api/contact')
      .send({ name: 'A', email: 'bad', subject: 'x', message: 'short' })
      .expect(400);

    // Invalid phone number on contact form rejected (400)
    await request(app)
      .post('/api/contact')
      .send({
        name: 'Eric Ndayisaba',
        organization: 'Kigali Creative Hub',
        email: 'eric@example.com',
        phone: '123',
        subject: 'Partnership Inquiry',
        message: 'We would love to collaborate on a cultural documentary.',
      })
      .expect(400);

    // Valid contact with all 6 fields (name, organization, email, phone, subject, message)
    const contactRes = await request(app)
      .post('/api/contact')
      .send({
        name: 'Eric Ndayisaba',
        organization: 'Kigali Creative Hub',
        email: 'eric@example.com',
        phone: '+250 788 366 317',
        subject: 'Partnership Inquiry',
        message: 'We would love to collaborate on a cultural documentary.',
      })
      .expect(201);
    assert.equal(contactRes.body.data.status, 'unread');
    assert.equal(contactRes.body.data.organization, 'Kigali Creative Hub');
    assert.equal(contactRes.body.data.phone, '+250 788 366 317');

    // Update contact status
    await request(app)
      .patch(`/api/contact/${contactRes.body.data.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'read' })
      .expect(200);

    // Newsletter subscribe & duplicate check
    const sub1 = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'viewer@rwanda.rw', language: 'rw', source: 'homepage' })
      .expect(201);
    assert.equal(sub1.body.meta.duplicate, false);

    const sub2 = await request(app)
      .post('/api/newsletter/subscribe')
      .send({ email: 'viewer@rwanda.rw', language: 'rw', source: 'footer' })
      .expect(200);
    assert.equal(sub2.body.meta.duplicate, true);

    // Formula-injection safety check on CSV utility & export endpoint
    assert.equal(toSafeCsvCell('=CMD|"/C calc"!A0'), `"'=CMD|""/C calc""!A0"`);
    const csvRes = await request(app)
      .get('/api/newsletter/export.csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.match(csvRes.text, /viewer@rwanda\.rw/);

    // Unsubscribe
    await request(app)
      .post('/api/newsletter/unsubscribe')
      .send({ email: 'viewer@rwanda.rw' })
      .expect(200);

    // Analytics tracking + RBAC-protected analytics queries
    await request(app)
      .post('/api/analytics/event')
      .send({
        eventType: 'watch_visit',
        path: '/watch/SZF3De5mFDE',
        videoYoutubeId: 'SZF3De5mFDE',
      })
      .expect(201);

    await request(app).get('/api/analytics/overview?range=7d').expect(401);

    const viewerReg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'viewer-analytics@example.com', fullName: 'Viewer', password: 'Password123!' })
      .expect(201);
    await request(app)
      .get('/api/analytics/overview?range=7d')
      .set('Authorization', `Bearer ${viewerReg.body.data.accessToken}`)
      .expect(403);

    const ovRes = await request(app)
      .get('/api/analytics/overview?range=7d')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(ovRes.body.data.summary.videoClicks, 1);
    assert.equal(ovRes.body.data.trafficSeries.length, 7);

    // Unknown API route returns 404 JSON
    const nfRes = await request(app).get('/api/does-not-exist').expect(404);
    assert.equal(nfRes.body.ok, false);
    assert.equal(nfRes.body.error.code, 'NOT_FOUND');
  });

  it('supports video pagination, editorial overrides preservation/reset, series episode management, and site settings', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'chief@isokotvrwanda.rw',
        fullName: 'Chief Admin',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    const viewerRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'v@example.com', fullName: 'Viewer', password: 'Password123!' })
      .expect(201);

    // Pagination & filtering
    const page1 = await request(app).get('/api/videos?category=entertainment&page=1&limit=2').expect(200);
    assert.ok(page1.body.data.length <= 2);
    assert.equal(page1.body.meta.page, 1);
    assert.equal(page1.body.meta.limit, 2);
    assert.ok(page1.body.meta.total >= 1);

    const firstVideo = page1.body.data[0];
    const originalYtTitle = firstVideo.youtubeTitle || firstVideo.title;

    // Set editorial override while preserving youtubeTitle
    const patched = await request(app)
      .patch(`/api/videos/${firstVideo.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ editorialTitle: 'Edited Kigali Comedy Spotlight', isTrending: true })
      .expect(200);
    assert.equal(patched.body.data.title, 'Edited Kigali Comedy Spotlight');
    assert.equal(patched.body.data.youtubeTitle, originalYtTitle);
    assert.equal(patched.body.data.isTrending, true);

    // Reset editorialTitle back to null restores original YouTube title
    const cleared = await request(app)
      .patch(`/api/videos/${firstVideo.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ editorialTitle: null })
      .expect(200);
    assert.equal(cleared.body.data.title, originalYtTitle);

    // Series episode assignment and removal
    const seriesList = await request(app).get('/api/series').expect(200);
    const targetSeriesId = seriesList.body.data[0].id;
    const assignRes = await request(app)
      .post(`/api/series/${targetSeriesId}/episodes`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ videoId: firstVideo.id, episodeNumber: 99 })
      .expect(201);
    assert.equal(
      assignRes.body.data.episodes.some((ep: { videoId: string }) => ep.videoId === firstVideo.id),
      true
    );

    const removeEpRes = await request(app)
      .delete(`/api/series/${targetSeriesId}/episodes/${firstVideo.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(
      removeEpRes.body.data.episodes.some(
        (ep: { videoId: string; episodeNumber: number }) =>
          ep.videoId === firstVideo.id && ep.episodeNumber === 99
      ),
      false
    );

    // Public settings expose official phone +250 788 366 317 and empty unconfigured email
    const pubSettings = await request(app).get('/api/company/settings').expect(200);
    assert.equal(pubSettings.body.data.contact_phone, '+250 788 366 317');
    assert.equal(pubSettings.body.data.contact_email, '');

    // Site settings RBAC + persistence + email validation
    await request(app)
      .get('/api/admin/settings')
      .set('Authorization', `Bearer ${viewerRes.body.data.accessToken}`)
      .expect(403);

    await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ settings: { contact_email: 'not-an-email' } })
      .expect(400);

    const putSettings = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ settings: { contact_email: 'studio@isokotvrwanda.rw', default_language: 'rw' } })
      .expect(200);
    assert.equal(putSettings.body.data.contact_email, 'studio@isokotvrwanda.rw');
    assert.equal(putSettings.body.data.default_language, 'rw');

    // Clearing contact_email back to empty string is permitted
    const clearEmail = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ settings: { contact_email: '' } })
      .expect(200);
    assert.equal(clearEmail.body.data.contact_email, '');
  });

  it('handles full community discussions lifecycle (CRUD, likes, moderation, ownership RBAC, pagination)', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'mod-posts@isokotvrwanda.rw',
        fullName: 'Lead Moderator',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    const u1 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'poster1@example.com', fullName: 'Jean Paul', password: 'Password123!' })
      .expect(201);
    const u2 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'poster2@example.com', fullName: 'Clarisse', password: 'Password123!' })
      .expect(201);

    await request(app)
      .post('/api/community/posts')
      .send({ title: 'Unauth post', content: 'Should fail cleanly.', categorySlug: 'culture' })
      .expect(401);

    const post1 = await request(app)
      .post('/api/community/posts')
      .set('Authorization', `Bearer ${u1.body.data.accessToken}`)
      .send({
        title: 'Best Isoko Comedy Episode?',
        content: 'Papa Mucunyi episodes always make my whole family laugh!',
        categorySlug: 'entertainment',
        authorLocation: 'Huye, Rwanda',
      })
      .expect(201);
    const postId = post1.body.data.id;

    // Toggle like on & off
    const like1 = await request(app)
      .post(`/api/community/posts/${postId}/like`)
      .set('Authorization', `Bearer ${u2.body.data.accessToken}`)
      .expect(200);
    assert.equal(like1.body.data.likesCount, 1);
    assert.equal(like1.body.data.liked, true);

    const listViewer = await request(app)
      .get('/api/community/posts?page=1&limit=10')
      .set('Authorization', `Bearer ${u2.body.data.accessToken}`)
      .expect(200);
    assert.equal(listViewer.body.data[0].viewerHasLiked, true);

    // Non-owner cannot delete another user's post
    await request(app)
      .delete(`/api/community/posts/${postId}`)
      .set('Authorization', `Bearer ${u2.body.data.accessToken}`)
      .expect(403);

    // Moderator flags post -> excluded from public feed
    await request(app)
      .patch(`/api/community/posts/${postId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'flagged' })
      .expect(200);

    const publicFeed = await request(app).get('/api/community/posts').expect(200);
    assert.equal(publicFeed.body.data.some((p: { id: string }) => p.id === postId), false);

    // Owner deletes post
    await request(app)
      .delete(`/api/community/posts/${postId}`)
      .set('Authorization', `Bearer ${u1.body.data.accessToken}`)
      .expect(200);
  });

  it('revokes refresh tokens on password reset, account blocking, and role changes', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'security-admin@isokotvrwanda.rw',
        fullName: 'Security Admin',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    const u1 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'session1@example.com', fullName: 'User One', password: 'Password123!' })
      .expect(201);
    const u1Cookies = u1.headers['set-cookie'];

    // Role change revokes active refresh tokens
    await request(app)
      .patch(`/api/admin/users/${u1.body.data.user.id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'EDITOR' })
      .expect(200);

    await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', u1Cookies)
      .set('X-Requested-With', 'XMLHttpRequest')
      .expect(401);

    // Login again, then trigger password reset -> revokes active refresh tokens
    const u1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'session1@example.com', password: 'Password123!' })
      .expect(200);
    const resetCookies = u1Login.headers['set-cookie'];
    const rawResetToken = 'reset_token_test_1234567890abcdef';
    await authRepository.setResetToken(
      u1.body.data.user.id,
      sha256(rawResetToken),
      new Date(Date.now() + 60_000)
    );
    await request(app)
      .post('/api/auth/reset-password')
      .send({ token: rawResetToken, newPassword: 'NewStrongPassword123!' })
      .expect(200);

    await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', resetCookies)
      .set('X-Requested-With', 'XMLHttpRequest')
      .expect(401);

    // Login with new password, then block user -> revokes refresh tokens
    const u1NewLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'session1@example.com', password: 'NewStrongPassword123!' })
      .expect(200);
    const blockedCookies = u1NewLogin.headers['set-cookie'];

    await request(app)
      .patch(`/api/admin/users/${u1.body.data.user.id}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ blocked: true })
      .expect(200);

    await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', blockedCookies)
      .set('X-Requested-With', 'XMLHttpRequest')
      .expect(401);
  });

  it('has valid SQL migration files and safe database fallback diagnostics', async () => {
    const mig1 = await fs.readFile(
      path.resolve(__dirname, '../migrations/001_initial_schema.sql'),
      'utf8'
    );
    assert.match(mig1, /CREATE TABLE IF NOT EXISTS users/);
    assert.match(mig1, /CREATE TABLE IF NOT EXISTS videos/);
    assert.match(mig1, /CREATE TABLE IF NOT EXISTS analytics_events/);
    assert.match(mig1, /CREATE TABLE IF NOT EXISTS admin_activity_logs/);

    const status = getDatabaseStatus();
    assert.equal(status.mode, 'preview_memory');

    assert.equal(resolveMysqlSslOptions({ ssl: false, sslCa: '', host: 'localhost' }), undefined);
    const tidbSsl = resolveMysqlSslOptions({
      ssl: false,
      sslCa: '/etc/ssl/cert.pem',
      host: 'gateway01.us-west-2.prod.aws.tidbcloud.com',
    });
    assert.ok(tidbSsl);
    assert.equal(tidbSsl.rejectUnauthorized, true);
    assert.equal(tidbSsl.minVersion, 'TLSv1.2');

    const mig2 = await fs.readFile(
      path.resolve(__dirname, '../migrations/002_seed_official_isokotv.sql'),
      'utf8'
    );
    const mig3 = await fs.readFile(
      path.resolve(__dirname, '../migrations/003_corporate_platform.sql'),
      'utf8'
    );
    const mig4 = await fs.readFile(
      path.resolve(__dirname, '../migrations/004_service_inquiries.sql'),
      'utf8'
    );
    const stmts1 = parseSqlStatements(mig1);
    const stmts2 = parseSqlStatements(mig2);
    const stmts3 = parseSqlStatements(mig3);
    const stmts4 = parseSqlStatements(mig4);
    assert.match(stmts1[0], /^CREATE TABLE IF NOT EXISTS schema_migrations/);
    assert.match(stmts2[0], /^INSERT IGNORE INTO roles/);
    assert.equal(stmts3.length, 11);
    assert.equal(stmts4.length, 3);
    assert.match(mig3, /CREATE TABLE IF NOT EXISTS services/);
    assert.match(mig3, /CREATE TABLE IF NOT EXISTS portfolio_projects/);
    assert.match(mig3, /CREATE TABLE IF NOT EXISTS casting_applications/);
    assert.match(mig4, /CREATE TABLE IF NOT EXISTS service_inquiries/);
    assert.match(mig4, /CREATE TABLE IF NOT EXISTS service_inquiry_attachments/);
    assert.match(mig4, /CREATE TABLE IF NOT EXISTS service_inquiry_history/);
  });

  it('serves and secures corporate platform APIs (company, services, portfolio, newsroom, casting, media, project intake)', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'corp-admin@isokotvrwanda.rw',
        fullName: 'Corporate Admin',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    const viewerRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'viewer-corp@example.com', fullName: 'Viewer', password: 'Password123!' })
      .expect(201);
    const viewerToken = viewerRes.body.data.accessToken;

    // 1. Public Company Settings, Profile, Team, Partners
    const pubSettings = await request(app).get('/api/company/settings').expect(200);
    assert.equal(pubSettings.body.data.tagline, 'Stories. Creativity. Impact.');

    const profileRes = await request(app).get('/api/company/profile').expect(200);
    assert.ok(profileRes.body.data.length >= 4);

    // RBAC check on editing profile
    await request(app)
      .put('/api/company/profile/mission')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ title: 'Hack', content: 'Attempted unauthorized change.' })
      .expect(403);

    const updatedMission = await request(app)
      .put('/api/company/profile/mission')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Updated Mission',
        content: 'Updated editorial mission statement for ISOKO TV RWANDA LTD.',
      })
      .expect(200);
    assert.equal(updatedMission.body.data.title, 'Updated Mission');

    // 2. Services (6 defaults + CRUD)
    const servicesRes = await request(app).get('/api/services').expect(200);
    assert.equal(servicesRes.body.data.length, 6);
    await request(app).get('/api/services/video-production').expect(200);

    const newSrv = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug: 'sound-design-scoring',
        title: 'Sound Design & Scoring',
        subtitle: 'Studio Audio Post-Production',
        summary: 'Broadcast mixing, foley, and voice mastering in Kigali.',
        description: 'Full sound post-production workflows for film, commercial, and broadcast.',
        deliverables: ['Broadcast LUFS Mastering', 'Voiceover Recording'],
        categoryLabel: 'Audio Division',
        heroImageUrl: '/src/assets/images/hero_cinema_production_1795603032475.jpg',
      })
      .expect(201);
    assert.equal(newSrv.body.data.slug, 'sound-design-scoring');

    // 3. Portfolio (8 categories + pagination + CRUD)
    const catsRes = await request(app).get('/api/portfolio/categories').expect(200);
    assert.equal(catsRes.body.data.length, 8);

    const portList = await request(app).get('/api/portfolio?page=1&limit=4').expect(200);
    assert.ok(portList.body.data.length >= 1);
    assert.equal(portList.body.meta.page, 1);

    // 4. Newsroom & Behind the Scenes filtering
    const btsList = await request(app).get('/api/newsroom?type=behind_the_scenes').expect(200);
    assert.ok(btsList.body.data.every((a: { articleType: string }) => a.articleType === 'behind_the_scenes'));

    // 5. Project Intake + Honeypot drop
    const projContact = await request(app)
      .post('/api/contact')
      .send({
        name: 'Diane Ingabire',
        email: 'diane@rwanda-org.rw',
        subject: 'Documentary Production Proposal',
        message: 'Looking for a 10-minute institutional documentary across three districts.',
        inquiryType: 'project',
        organization: 'Rwanda Development Group',
        serviceSlug: 'film-documentary',
        budgetRange: '$5,000 – $15,000',
        timeline: 'Standard (3–6 weeks)',
      })
      .expect(201);
    assert.equal(projContact.body.data.inquiryType, 'project');
    assert.equal(projContact.body.data.organization, 'Rwanda Development Group');

    // Honeypot silently drops spam without error
    const spamDrop = await request(app)
      .post('/api/contact')
      .send({
        name: 'Bot',
        email: 'bot@spam.example',
        subject: 'Spam offer',
        message: 'Automated spam submission test payload.',
        website: 'https://spam-link.example',
      })
      .expect(200);
    assert.equal(spamDrop.body.data.ignored, true);

    // 6. Casting, PII Protection, Multipart Upload, & Safe Application Tracking
    const oppRes = await request(app).get('/api/casting/opportunities').expect(200);
    assert.ok(oppRes.body.data.length >= 1);
    const openOpp = oppRes.body.data.find((o: { status: string }) => o.status === 'open');
    assert.ok(openOpp);

    // Register talent with private PII + CV attachment -> verify public /talents strips PII
    const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
    const talSubmit = await request(app)
      .post('/api/casting/talents')
      .field('fullName', 'Eric Mutabazi')
      .field('email', 'private-eric@example.com')
      .field('phone', '+250788123456')
      .field('location', 'Kigali, Rwanda')
      .field('specialty', 'actor')
      .field('bio', 'Bilingual screen actor and stage performer based in Kigali.')
      .field('skills', 'Kinyarwanda, English, Stage Combat')
      .attach('cv', fakePdf, { filename: 'eric-cv.pdf', contentType: 'application/pdf' })
      .expect(201);
    assert.equal(talSubmit.body.data.cvUploaded, true);

    // Admin approves & enables public showcase
    await request(app)
      .patch(`/api/casting/talents/${talSubmit.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved', isPublicShowcase: true })
      .expect(200);

    const publicTalents = await request(app).get('/api/casting/talents').expect(200);
    const ericPublic = publicTalents.body.data.find(
      (t: { fullName: string }) => t.fullName === 'Eric Mutabazi'
    );
    assert.ok(ericPublic);
    assert.equal('email' in ericPublic, false);
    assert.equal('phone' in ericPublic, false);
    assert.equal('cvFilePath' in ericPublic, false);

    // Check private CV download RBAC & path traversal blocking
    const adminTalents = await request(app)
      .get('/api/casting/admin/talents')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const ericAdmin = adminTalents.body.data.find(
      (t: { id: string }) => t.id === talSubmit.body.data.id
    );
    assert.ok(ericAdmin.cvFilePath);

    await request(app).get(`/api/casting/files/${ericAdmin.cvFilePath}`).expect(401);
    await request(app)
      .get(`/api/casting/files/${ericAdmin.cvFilePath}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);
    await request(app)
      .get(`/api/casting/files/${ericAdmin.cvFilePath}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app)
      .get('/api/casting/files/..%2F..%2Fpackage.json')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    // Submit application -> verify tracking code lookup requires BOTH code + email
    const appSubmit = await request(app)
      .post('/api/casting/applications')
      .send({
        opportunityId: openOpp.id,
        applicantName: 'Nadia Uwase',
        email: 'nadia@example.com',
        phone: '+250788654321',
        location: 'Kigali, Rwanda',
        coverNote: 'Five years of broadcast hosting and field documentary presenting.',
      })
      .expect(201);
    const code = appSubmit.body.data.trackingCode;
    assert.match(code, /^ISOKO-/);

    await request(app)
      .get(`/api/casting/applications/track?code=${code}&email=wrong@example.com`)
      .expect(404);

    const trackOk = await request(app)
      .get(`/api/casting/applications/track?code=${code}&email=nadia@example.com`)
      .expect(200);
    assert.equal(trackOk.body.data.status, 'submitted');

    // 7. Media Library upload MIME rejection & valid JPEG upload + retrieval + delete
    await request(app)
      .post('/api/media/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('not-an-image'), { filename: 'bad.txt', contentType: 'text/plain' })
      .expect(400);

    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    const mediaUpload = await request(app)
      .post('/api/media/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'Studio Frame')
      .field('category', 'portfolio')
      .attach('file', tinyPng, { filename: 'frame.png', contentType: 'image/png' })
      .expect(201);
    assert.match(mediaUpload.body.data.urlPath, /^\/api\/media\/files\//);

    await request(app).get(mediaUpload.body.data.urlPath).expect(200);
    await request(app)
      .delete(`/api/media/${mediaUpload.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('validates, persists, secures attachments, and manages all 6 HIRE ISOKO TV service inquiry forms', async () => {
    const bootRes = await request(app)
      .post('/api/auth/bootstrap-admin')
      .send({
        email: 'inquiries-admin@isokotvrwanda.rw',
        fullName: 'Head Producer',
        password: 'StrongPassword123!',
      })
      .expect(201);
    const adminToken = bootRes.body.data.accessToken;

    const viewerReg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'client-viewer@example.com', fullName: 'Viewer', password: 'Password123!' })
      .expect(201);
    const viewerToken = viewerReg.body.data.accessToken;

    // 1. Validation failures
    await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'video-production',
        fullName: 'A',
        email: 'not-an-email',
        phone: '123',
      })
      .expect(400);

    await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'digital-media-communication',
        fullName: 'Claire Mukamana',
        email: 'claire@org.rw',
        phone: '+250788111222',
        communicationServiceRequired: 'Digital Campaign Strategy',
        organizationWebsite: 'javascript:alert(1)',
        projectObjectives: 'Build regional awareness across Kigali and secondary cities.',
        targetAudience: 'Youth entrepreneurs',
        expectedDuration: '3 months',
      })
      .expect(400);

    // Reject unsafe SVG/executable attachment
    await request(app)
      .post('/api/service-inquiries')
      .field('serviceSlug', 'video-production')
      .field('fullName', 'Sandrine Uwera')
      .field('email', 'sandrine@company.rw')
      .field('phone', '+250788223344')
      .field('videoType', 'Corporate Video')
      .field('projectTitle', 'Unsafe Upload Check')
      .field('projectDescription', 'Detailed corporate overview video across Kigali offices.')
      .field('intendedAudience', 'Investors and clients')
      .field('projectLocation', 'Kigali')
      .field('expectedProductionDate', '2026-06-15')
      .attach('attachments', Buffer.from('<svg></svg>'), {
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
      })
      .expect(400);

    // 2. Honeypot spam drop
    const hpRes = await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'video-production',
        fullName: 'Spammer',
        email: 'spam@example.com',
        phone: '+250788000000',
        hpWebsite: 'https://spam.example',
      })
      .expect(200);
    assert.equal(hpRes.body.data.ignored, true);

    // 3A. Video Production with valid PDF attachment + duplicate guard check
    const fakePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
    const videoRes = await request(app)
      .post('/api/service-inquiries')
      .field('serviceSlug', 'video-production')
      .field('fullName', 'Jean Bosco Mugisha')
      .field('organization', 'Kigali Energy Corp')
      .field('email', 'bosco@energy.rw')
      .field('phone', '+250788334455')
      .field('estimatedBudget', '$4,000')
      .field(
        'details',
        JSON.stringify({
          videoType: 'Corporate Video',
          projectTitle: 'Kigali Clean Grid Showcase',
          projectDescription: 'A 4-minute corporate film covering solar deployment across districts.',
          intendedAudience: 'Institutional stakeholders and partners',
          projectLocation: 'Kigali & Rwamagana',
          expectedProductionDate: '2026-07-01',
          additionalRequirements: 'Include English & Kinyarwanda subtitles.',
        })
      )
      .attach('attachments', fakePdf, { filename: 'brief.pdf', contentType: 'application/pdf' })
      .expect(201);
    assert.match(videoRes.body.data.referenceCode, /^ISOKO-INQ-/);
    assert.equal(videoRes.body.data.status, 'NEW');
    assert.equal(videoRes.body.data.attachmentCount, 1);

    // Duplicate check returns 409 Conflict
    await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'video-production',
        fullName: 'Jean Bosco Mugisha',
        organization: 'Kigali Energy Corp',
        email: 'bosco@energy.rw',
        phone: '+250788334455',
        videoType: 'Corporate Video',
        projectTitle: 'Kigali Clean Grid Showcase',
        projectDescription: 'A 4-minute corporate film covering solar deployment across districts.',
        intendedAudience: 'Institutional stakeholders and partners',
        projectLocation: 'Kigali & Rwamagana',
        expectedProductionDate: '2026-07-01',
      })
      .expect(409);

    // 3B. Photography
    const photoRes = await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'photography',
        fullName: 'Alice Nyiraneza',
        organization: 'Rwanda Coffee Cooperative',
        email: 'alice@coffee.rw',
        phone: '+250788445566',
        photographyType: 'Documentary Photography',
        eventOrProjectName: 'Harvest Season Field Portraits',
        expectedPhotographsOrCoverage: '60 high-res edited farmer & processing portraits',
        projectLocation: 'Huye & Nyamasheke',
        photographyDate: '2026-06-20',
        additionalInstructions: 'Deliver 10 express press selects within 48h.',
      })
      .expect(201);
    assert.equal(photoRes.body.data.serviceSlug, 'photography');

    // 3C. Film & Documentary Production
    const filmRes = await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'film-documentary',
        fullName: 'Patrick Habimana',
        organization: 'Heritage Foundation',
        email: 'patrick@heritage.rw',
        phone: '+250788556677',
        productionType: 'Short Documentary',
        filmTitle: 'Echoes of Nyungwe',
        projectConcept: 'A 20-minute observational documentary on forest conservation rangers.',
        expectedDuration: '20 minutes',
        productionLocation: 'Nyungwe National Park',
        expectedTimeline: '6 weeks',
        requiredServices: ['Concept & Scripting', 'Principal Cinematography', 'Editing & Color Grading'],
      })
      .expect(201);
    assert.equal(filmRes.body.data.serviceSlug, 'film-documentary');

    // 3D. Animation & Motion Graphics
    const animRes = await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'animation-motion-graphics',
        fullName: 'Grace Uwimana',
        organization: 'FinTech Rwanda',
        email: 'grace@fintech.rw',
        phone: '+250788667788',
        animationType: '2D Explainer Animation',
        projectTitle: 'Instant Merchant Onboarding Guide',
        ideaDescription: 'Clean 2D character and UI explainer demonstrating mobile QR payments.',
        expectedDuration: '75 seconds',
        preferredVisualStyle: 'Warm editorial vector + bold typography',
        expectedDeliveryDate: '2026-06-10',
      })
      .expect(201);
    assert.equal(animRes.body.data.serviceSlug, 'animation-motion-graphics');

    // 3E. Graphic Design & Branding
    const designRes = await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'graphic-design-branding',
        fullName: 'Olivier Niyonzima',
        organization: 'Kigali Book Collective',
        email: 'olivier@kigalibooks.rw',
        phone: '+250788778899',
        designServiceRequired: 'Complete Brand Identity System',
        projectDescription: 'Develop a contemporary bilingual literary press visual identity.',
        brandInformation: 'Independent Rwandan publisher championing East African essays and fiction.',
        requiredDeliverables: 'Logo suite, brand manual, book spine templates, social kit',
        expectedDeadline: '2026-06-30',
      })
      .expect(201);
    assert.equal(designRes.body.data.serviceSlug, 'graphic-design-branding');

    // 3F. Digital Media & Communication
    const digitalRes = await request(app)
      .post('/api/service-inquiries')
      .send({
        serviceSlug: 'digital-media-communication',
        fullName: 'Solange Ingabire',
        organization: 'Rwanda Youth Forum',
        email: 'solange@youthforum.rw',
        phone: '+250788889900',
        communicationServiceRequired: 'Digital Campaign Strategy',
        organizationWebsite: 'https://youthforum.rw',
        socialMediaLinks: '@rwandayouthforum',
        projectObjectives: 'Drive summit registrations and livestream engagement across East Africa.',
        targetAudience: 'University students and young founders (18–32)',
        expectedDuration: '2 months',
        additionalRequirements: 'Include bilingual EN/RW copywriting.',
      })
      .expect(201);
    assert.equal(digitalRes.body.data.serviceSlug, 'digital-media-communication');

    // 4. Admin listing, filtering, search, private attachment RBAC, status update & history
    await request(app).get('/api/service-inquiries').expect(401);
    await request(app)
      .get('/api/service-inquiries')
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);

    const allRes = await request(app)
      .get('/api/service-inquiries')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(allRes.body.data.length, 6);

    const filteredRes = await request(app)
      .get('/api/service-inquiries?serviceSlug=film-documentary&q=Nyungwe')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(filteredRes.body.data.length, 1);
    assert.equal(filteredRes.body.data[0].projectTitle, 'Echoes of Nyungwe');

    // Private attachment RBAC & confinement check
    const videoInquiryDetail = await request(app)
      .get(`/api/service-inquiries/${videoRes.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const storedName = videoInquiryDetail.body.data.attachments[0].storedName;

    await request(app).get(`/api/service-inquiries/files/${storedName}`).expect(401);
    await request(app)
      .get(`/api/service-inquiries/files/${storedName}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);
    await request(app)
      .get('/api/service-inquiries/files/..%2F..%2Fpackage.json')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    const fileDl = await request(app)
      .get(`/api/service-inquiries/files/${storedName}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(fileDl.headers['x-content-type-options'], 'nosniff');

    // Status update + internal notes + history log
    const updatedInq = await request(app)
      .patch(`/api/service-inquiries/${videoRes.body.data.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'QUOTATION_SENT',
        internalNotes: 'Sent 2-day Kigali + Rwamagana shoot estimate.',
        historyNote: 'Dispatched quotation PDF to client',
      })
      .expect(200);
    assert.equal(updatedInq.body.data.status, 'QUOTATION_SENT');
    assert.equal(
      updatedInq.body.data.internalNotes,
      'Sent 2-day Kigali + Rwamagana shoot estimate.'
    );
    assert.equal(updatedInq.body.data.history.length, 2);
    assert.equal(updatedInq.body.data.history[0].action, 'STATUS_UPDATED');
    assert.equal(updatedInq.body.data.history[0].newStatus, 'QUOTATION_SENT');
  });
});
