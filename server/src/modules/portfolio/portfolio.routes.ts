import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { PORTFOLIO_CATEGORIES } from '../../data/corporateCatalog.ts';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { NotFoundError } from '../../middleware/errorHandler.ts';
import { validate } from '../../middleware/validation.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type {
  PortfolioCategorySlug,
  PortfolioCredit,
  PortfolioProjectRecord,
} from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface PortfolioRow extends RowDataPacket {
  id: string;
  slug: string;
  title: string;
  category_slug: PortfolioCategorySlug;
  client_name: string | null;
  summary: string;
  description: string;
  credits_json: unknown;
  video_url: string | null;
  youtube_id: string | null;
  cover_image_url: string;
  gallery_json: unknown;
  production_date: string | null;
  location: string;
  is_placeholder: number;
  is_featured: number;
  is_published: number;
  created_at: Date | string;
}

function parseArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapProject(r: PortfolioRow): PortfolioProjectRecord {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    categorySlug: r.category_slug,
    clientName: r.client_name,
    summary: r.summary,
    description: r.description,
    credits: parseArray<PortfolioCredit>(r.credits_json),
    videoUrl: r.video_url,
    youtubeId: r.youtube_id,
    coverImageUrl: r.cover_image_url,
    gallery: parseArray<string>(r.gallery_json),
    productionDate: r.production_date,
    location: r.location,
    isPlaceholder: Boolean(r.is_placeholder),
    isFeatured: Boolean(r.is_featured),
    isPublished: Boolean(r.is_published),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

const PORTFOLIO_CATEGORY_SLUGS = [
  'documentary-films',
  'corporate-videos',
  'institutional-productions',
  'television-productions',
  'event-coverage',
  'photography',
  'promotional-campaigns',
  'creative-projects',
] as const;

const portfolioBodySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(255),
  categorySlug: z.enum(PORTFOLIO_CATEGORY_SLUGS),
  clientName: z.string().trim().max(200).nullable().optional(),
  summary: z.string().trim().min(5).max(2000),
  description: z.string().trim().min(10).max(20000),
  credits: z
    .array(
      z.object({
        role: z.string().trim().min(1).max(100),
        name: z.string().trim().min(1).max(160),
      })
    )
    .optional(),
  videoUrl: z.string().trim().max(512).nullable().optional(),
  youtubeId: z.string().trim().max(32).nullable().optional(),
  coverImageUrl: z.string().trim().min(1).max(512),
  gallery: z.array(z.string().trim().max(512)).optional(),
  productionDate: z.string().trim().max(64).nullable().optional(),
  location: z.string().trim().max(160).optional(),
  isPlaceholder: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

const router = Router();

router.get('/categories', (_req, res) => {
  res.json({ ok: true, data: PORTFOLIO_CATEGORIES });
});

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const featured = req.query.featured === 'true';
    const isStaff = Boolean(
      req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'].includes(r))
    );
    const includeUnpublished = isStaff && req.query.includeUnpublished === 'true';
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(Math.max(1, Number(req.query.limit || 24) || 24), 100);

    let items: PortfolioProjectRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<PortfolioRow[]>(
        'SELECT * FROM portfolio_projects ORDER BY is_featured DESC, created_at DESC'
      );
      items = rows.map(mapProject);
    } else {
      items = [...previewStore.portfolioProjects].sort(
        (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.createdAt.localeCompare(a.createdAt)
      );
    }

    if (!includeUnpublished) items = items.filter((p) => p.isPublished);
    if (category && category !== 'all') items = items.filter((p) => p.categorySlug === category);
    if (featured) items = items.filter((p) => p.isFeatured);
    if (q) {
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          (p.clientName?.toLowerCase().includes(q) ?? false) ||
          p.categorySlug.toLowerCase().includes(q)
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
    let item: PortfolioProjectRecord | undefined;
    if (isDatabaseReady()) {
      const rows = await dbQuery<PortfolioRow[]>(
        'SELECT * FROM portfolio_projects WHERE slug = ? OR id = ? LIMIT 1',
        [slug, slug]
      );
      item = rows[0] ? mapProject(rows[0]) : undefined;
    } else {
      item = previewStore.portfolioProjects.find((p) => p.slug === slug || p.id === slug);
    }
    if (!item || (!item.isPublished && !isStaff)) {
      throw new NotFoundError('Production project not found');
    }
    res.json({ ok: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: portfolioBodySchema }),
  async (req, res, next) => {
    try {
      const id = generateId('proj');
      const b = req.body;
      let created: PortfolioProjectRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO portfolio_projects
            (id, slug, title, category_slug, client_name, summary, description, credits_json, video_url, youtube_id, cover_image_url, gallery_json, production_date, location, is_placeholder, is_featured, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            b.slug,
            b.title,
            b.categorySlug,
            b.clientName ?? null,
            b.summary,
            b.description,
            JSON.stringify(b.credits ?? []),
            b.videoUrl ?? null,
            b.youtubeId ?? null,
            b.coverImageUrl,
            JSON.stringify(b.gallery ?? [b.coverImageUrl]),
            b.productionDate ?? null,
            b.location || 'Kigali, Rwanda',
            b.isPlaceholder ? 1 : 0,
            b.isFeatured ? 1 : 0,
            b.isPublished !== false ? 1 : 0,
          ]
        );
        const rows = await dbQuery<PortfolioRow[]>(
          'SELECT * FROM portfolio_projects WHERE id = ? LIMIT 1',
          [id]
        );
        created = mapProject(rows[0]);
      } else {
        created = {
          id,
          slug: b.slug,
          title: b.title,
          categorySlug: b.categorySlug,
          clientName: b.clientName ?? null,
          summary: b.summary,
          description: b.description,
          credits: b.credits ?? [],
          videoUrl: b.videoUrl ?? null,
          youtubeId: b.youtubeId ?? null,
          coverImageUrl: b.coverImageUrl,
          gallery: b.gallery ?? [b.coverImageUrl],
          productionDate: b.productionDate ?? null,
          location: b.location || 'Kigali, Rwanda',
          isPlaceholder: Boolean(b.isPlaceholder),
          isFeatured: Boolean(b.isFeatured),
          isPublished: b.isPublished !== false,
          createdAt: new Date().toISOString(),
        };
        previewStore.portfolioProjects.unshift(created);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'PORTFOLIO_CREATE',
        resourceType: 'portfolio_project',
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
  validate({ body: portfolioBodySchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: PortfolioProjectRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<PortfolioRow[]>(
          'SELECT * FROM portfolio_projects WHERE id = ? LIMIT 1',
          [id]
        );
        if (!existing[0]) throw new NotFoundError('Production project not found');
        const cur = mapProject(existing[0]);
        await dbExecute(
          `UPDATE portfolio_projects SET slug=?, title=?, category_slug=?, client_name=?, summary=?, description=?, credits_json=?, video_url=?, youtube_id=?, cover_image_url=?, gallery_json=?, production_date=?, location=?, is_placeholder=?, is_featured=?, is_published=? WHERE id=?`,
          [
            b.slug ?? cur.slug,
            b.title ?? cur.title,
            b.categorySlug ?? cur.categorySlug,
            b.clientName !== undefined ? b.clientName : cur.clientName ?? null,
            b.summary ?? cur.summary,
            b.description ?? cur.description,
            JSON.stringify(b.credits ?? cur.credits),
            b.videoUrl !== undefined ? b.videoUrl : cur.videoUrl ?? null,
            b.youtubeId !== undefined ? b.youtubeId : cur.youtubeId ?? null,
            b.coverImageUrl ?? cur.coverImageUrl,
            JSON.stringify(b.gallery ?? cur.gallery),
            b.productionDate !== undefined ? b.productionDate : cur.productionDate ?? null,
            b.location ?? cur.location,
            b.isPlaceholder !== undefined ? (b.isPlaceholder ? 1 : 0) : cur.isPlaceholder ? 1 : 0,
            b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : cur.isFeatured ? 1 : 0,
            b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : cur.isPublished ? 1 : 0,
            id,
          ]
        );
        const rows = await dbQuery<PortfolioRow[]>(
          'SELECT * FROM portfolio_projects WHERE id = ? LIMIT 1',
          [id]
        );
        updated = rows[0] ? mapProject(rows[0]) : null;
      } else {
        const cur = previewStore.portfolioProjects.find((p) => p.id === id);
        if (!cur) throw new NotFoundError('Production project not found');
        Object.assign(cur, b);
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'PORTFOLIO_UPDATE',
        resourceType: 'portfolio_project',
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
        const resDel = await dbExecute('DELETE FROM portfolio_projects WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Production project not found');
      } else {
        const idx = previewStore.portfolioProjects.findIndex((p) => p.id === id);
        if (idx === -1) throw new NotFoundError('Production project not found');
        previewStore.portfolioProjects.splice(idx, 1);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'PORTFOLIO_DELETE',
        resourceType: 'portfolio_project',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export const portfolioRoutes = router;
