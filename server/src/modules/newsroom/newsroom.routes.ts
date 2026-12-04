import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { NotFoundError } from '../../middleware/errorHandler.ts';
import { validate } from '../../middleware/validation.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { NewsArticleRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface NewsRow extends RowDataPacket {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags_json: unknown;
  article_type: 'news' | 'behind_the_scenes';
  cover_image_url: string;
  gallery_json: unknown;
  author_name: string;
  author_role: string;
  is_placeholder: number;
  is_featured: number;
  status: 'published' | 'draft';
  published_at: Date | string;
}

function parseStrings(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapArticle(r: NewsRow): NewsArticleRecord {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    content: r.content,
    category: r.category,
    tags: parseStrings(r.tags_json),
    articleType: r.article_type,
    coverImageUrl: r.cover_image_url,
    gallery: parseStrings(r.gallery_json),
    authorName: r.author_name,
    authorRole: r.author_role,
    isPlaceholder: Boolean(r.is_placeholder),
    isFeatured: Boolean(r.is_featured),
    status: r.status,
    publishedAt: new Date(r.published_at).toISOString(),
  };
}

const articleSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(255),
  excerpt: z.string().trim().min(10).max(2000),
  content: z.string().trim().min(15).max(30000),
  category: z.string().trim().min(2).max(100),
  tags: z.array(z.string().trim().min(1).max(60)).optional(),
  articleType: z.enum(['news', 'behind_the_scenes']).default('news'),
  coverImageUrl: z.string().trim().min(1).max(512),
  gallery: z.array(z.string().trim().max(512)).optional(),
  authorName: z.string().trim().min(2).max(160),
  authorRole: z.string().trim().max(160).optional(),
  isPlaceholder: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  status: z.enum(['published', 'draft']).optional(),
  publishedAt: z.string().optional(),
});

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const type = typeof req.query.type === 'string' ? req.query.type : 'all';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const featured = req.query.featured === 'true';
    const isStaff = Boolean(
      req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'].includes(r))
    );
    const includeDrafts = isStaff && req.query.includeDrafts === 'true';
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(Math.max(1, Number(req.query.limit || 18) || 18), 100);

    let items: NewsArticleRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<NewsRow[]>(
        'SELECT * FROM news_articles ORDER BY is_featured DESC, published_at DESC'
      );
      items = rows.map(mapArticle);
    } else {
      items = [...previewStore.newsArticles].sort(
        (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.publishedAt.localeCompare(a.publishedAt)
      );
    }

    if (!includeDrafts) items = items.filter((a) => a.status === 'published');
    if (type === 'news' || type === 'behind_the_scenes') {
      items = items.filter((a) => a.articleType === type);
    }
    if (category && category !== 'all') {
      items = items.filter((a) => a.category.toLowerCase() === category);
    }
    if (tag) {
      items = items.filter((a) => a.tags.some((t) => t.toLowerCase() === tag));
    }
    if (featured) items = items.filter((a) => a.isFeatured);
    if (q) {
      items = items.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    const total = items.length;
    const start = (page - 1) * limit;
    const paged = items.slice(start, start + limit);

    res.json({
      ok: true,
      data: paged,
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const { slug } = req.params;
    const isStaff = Boolean(
      req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'].includes(r))
    );
    let article: NewsArticleRecord | undefined;
    if (isDatabaseReady()) {
      const rows = await dbQuery<NewsRow[]>(
        'SELECT * FROM news_articles WHERE slug = ? OR id = ? LIMIT 1',
        [slug, slug]
      );
      article = rows[0] ? mapArticle(rows[0]) : undefined;
    } else {
      article = previewStore.newsArticles.find((a) => a.slug === slug || a.id === slug);
    }
    if (!article || (article.status !== 'published' && !isStaff)) {
      throw new NotFoundError('Article not found');
    }
    res.json({ ok: true, data: article });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: articleSchema }),
  async (req, res, next) => {
    try {
      const id = generateId('news');
      const b = req.body;
      const publishedIso = b.publishedAt ? new Date(b.publishedAt).toISOString() : new Date().toISOString();
      let created: NewsArticleRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO news_articles
            (id, slug, title, excerpt, content, category, tags_json, article_type, cover_image_url, gallery_json, author_name, author_role, is_placeholder, is_featured, status, published_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            b.slug,
            b.title,
            b.excerpt,
            b.content,
            b.category,
            JSON.stringify(b.tags ?? []),
            b.articleType,
            b.coverImageUrl,
            JSON.stringify(b.gallery ?? [b.coverImageUrl]),
            b.authorName,
            b.authorRole || 'Editorial Desk',
            b.isPlaceholder ? 1 : 0,
            b.isFeatured ? 1 : 0,
            b.status || 'published',
            publishedIso.slice(0, 19).replace('T', ' '),
          ]
        );
        const rows = await dbQuery<NewsRow[]>('SELECT * FROM news_articles WHERE id = ? LIMIT 1', [id]);
        created = mapArticle(rows[0]);
      } else {
        created = {
          id,
          slug: b.slug,
          title: b.title,
          excerpt: b.excerpt,
          content: b.content,
          category: b.category,
          tags: b.tags ?? [],
          articleType: b.articleType,
          coverImageUrl: b.coverImageUrl,
          gallery: b.gallery ?? [b.coverImageUrl],
          authorName: b.authorName,
          authorRole: b.authorRole || 'Editorial Desk',
          isPlaceholder: Boolean(b.isPlaceholder),
          isFeatured: Boolean(b.isFeatured),
          status: b.status || 'published',
          publishedAt: publishedIso,
        };
        previewStore.newsArticles.unshift(created);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'NEWS_CREATE',
        resourceType: 'news_article',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: articleSchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: NewsArticleRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<NewsRow[]>('SELECT * FROM news_articles WHERE id = ? LIMIT 1', [id]);
        if (!existing[0]) throw new NotFoundError('Article not found');
        const cur = mapArticle(existing[0]);
        await dbExecute(
          `UPDATE news_articles SET slug=?, title=?, excerpt=?, content=?, category=?, tags_json=?, article_type=?, cover_image_url=?, gallery_json=?, author_name=?, author_role=?, is_placeholder=?, is_featured=?, status=? WHERE id=?`,
          [
            b.slug ?? cur.slug,
            b.title ?? cur.title,
            b.excerpt ?? cur.excerpt,
            b.content ?? cur.content,
            b.category ?? cur.category,
            JSON.stringify(b.tags ?? cur.tags),
            b.articleType ?? cur.articleType,
            b.coverImageUrl ?? cur.coverImageUrl,
            JSON.stringify(b.gallery ?? cur.gallery),
            b.authorName ?? cur.authorName,
            b.authorRole ?? cur.authorRole,
            b.isPlaceholder !== undefined ? (b.isPlaceholder ? 1 : 0) : cur.isPlaceholder ? 1 : 0,
            b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : cur.isFeatured ? 1 : 0,
            b.status ?? cur.status,
            id,
          ]
        );
        const rows = await dbQuery<NewsRow[]>('SELECT * FROM news_articles WHERE id = ? LIMIT 1', [id]);
        updated = rows[0] ? mapArticle(rows[0]) : null;
      } else {
        const cur = previewStore.newsArticles.find((a) => a.id === id);
        if (!cur) throw new NotFoundError('Article not found');
        Object.assign(cur, b);
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'NEWS_UPDATE',
        resourceType: 'news_article',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (isDatabaseReady()) {
        const resDel = await dbExecute('DELETE FROM news_articles WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Article not found');
      } else {
        const idx = previewStore.newsArticles.findIndex((a) => a.id === id);
        if (idx === -1) throw new NotFoundError('Article not found');
        previewStore.newsArticles.splice(idx, 1);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'NEWS_DELETE',
        resourceType: 'news_article',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export const newsroomRoutes = router;
