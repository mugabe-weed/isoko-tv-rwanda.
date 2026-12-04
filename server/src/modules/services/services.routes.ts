import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { NotFoundError } from '../../middleware/errorHandler.ts';
import { validate } from '../../middleware/validation.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { ServiceRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface ServiceRow extends RowDataPacket {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  deliverables_json: unknown;
  category_label: string;
  hero_image_url: string;
  icon_name: string;
  sort_order: number;
  is_featured: number;
  is_published: number;
  created_at: Date | string;
}

function parseDeliverables(val: unknown): string[] {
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

function mapService(r: ServiceRow): ServiceRecord {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle,
    summary: r.summary,
    description: r.description,
    deliverables: parseDeliverables(r.deliverables_json),
    categoryLabel: r.category_label,
    heroImageUrl: r.hero_image_url,
    iconName: r.icon_name,
    sortOrder: Number(r.sort_order),
    isFeatured: Boolean(r.is_featured),
    isPublished: Boolean(r.is_published),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

const serviceSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(200),
  subtitle: z.string().trim().min(2).max(300),
  summary: z.string().trim().min(10).max(2000),
  description: z.string().trim().min(10).max(15000),
  deliverables: z.array(z.string().trim().min(2).max(300)).min(1).max(20),
  categoryLabel: z.string().trim().min(2).max(120),
  heroImageUrl: z.string().trim().min(1).max(512),
  iconName: z.string().trim().max(64).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const includeAll = req.query.includeAll === 'true';
    let items: ServiceRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<ServiceRow[]>(
        'SELECT * FROM services ORDER BY sort_order ASC, created_at ASC'
      );
      items = rows.map(mapService);
    } else {
      items = [...previewStore.services].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!includeAll) {
      items = items.filter((s) => s.isPublished);
    }
    res.json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    let found: ServiceRecord | undefined;
    if (isDatabaseReady()) {
      const rows = await dbQuery<ServiceRow[]>(
        'SELECT * FROM services WHERE slug = ? OR id = ? LIMIT 1',
        [slug, slug]
      );
      found = rows[0] ? mapService(rows[0]) : undefined;
    } else {
      found = previewStore.services.find((s) => s.slug === slug || s.id === slug);
    }
    if (!found || !found.isPublished) {
      throw new NotFoundError('Service not found');
    }
    res.json({ ok: true, data: found });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: serviceSchema }),
  async (req, res, next) => {
    try {
      const id = generateId('srv');
      const b = req.body;
      let created: ServiceRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO services
            (id, slug, title, subtitle, summary, description, deliverables_json, category_label, hero_image_url, icon_name, sort_order, is_featured, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            b.slug,
            b.title,
            b.subtitle,
            b.summary,
            b.description,
            JSON.stringify(b.deliverables),
            b.categoryLabel,
            b.heroImageUrl,
            b.iconName || 'Film',
            b.sortOrder ?? 10,
            b.isFeatured !== false ? 1 : 0,
            b.isPublished !== false ? 1 : 0,
          ]
        );
        const rows = await dbQuery<ServiceRow[]>('SELECT * FROM services WHERE id = ? LIMIT 1', [id]);
        created = mapService(rows[0]);
      } else {
        created = {
          id,
          slug: b.slug,
          title: b.title,
          subtitle: b.subtitle,
          summary: b.summary,
          description: b.description,
          deliverables: b.deliverables,
          categoryLabel: b.categoryLabel,
          heroImageUrl: b.heroImageUrl,
          iconName: b.iconName || 'Film',
          sortOrder: b.sortOrder ?? previewStore.services.length + 1,
          isFeatured: b.isFeatured !== false,
          isPublished: b.isPublished !== false,
          createdAt: new Date().toISOString(),
        };
        previewStore.services.push(created);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'SERVICE_CREATE',
        resourceType: 'service',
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
  validate({ body: serviceSchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: ServiceRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<ServiceRow[]>('SELECT * FROM services WHERE id = ? LIMIT 1', [id]);
        if (!existing[0]) throw new NotFoundError('Service not found');
        const cur = mapService(existing[0]);
        await dbExecute(
          `UPDATE services SET slug=?, title=?, subtitle=?, summary=?, description=?, deliverables_json=?, category_label=?, hero_image_url=?, icon_name=?, sort_order=?, is_featured=?, is_published=? WHERE id=?`,
          [
            b.slug ?? cur.slug,
            b.title ?? cur.title,
            b.subtitle ?? cur.subtitle,
            b.summary ?? cur.summary,
            b.description ?? cur.description,
            JSON.stringify(b.deliverables ?? cur.deliverables),
            b.categoryLabel ?? cur.categoryLabel,
            b.heroImageUrl ?? cur.heroImageUrl,
            b.iconName ?? cur.iconName,
            b.sortOrder ?? cur.sortOrder,
            b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : cur.isFeatured ? 1 : 0,
            b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : cur.isPublished ? 1 : 0,
            id,
          ]
        );
        const rows = await dbQuery<ServiceRow[]>('SELECT * FROM services WHERE id = ? LIMIT 1', [id]);
        updated = rows[0] ? mapService(rows[0]) : null;
      } else {
        const cur = previewStore.services.find((s) => s.id === id);
        if (!cur) throw new NotFoundError('Service not found');
        Object.assign(cur, b);
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'SERVICE_UPDATE',
        resourceType: 'service',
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
        const resDel = await dbExecute('DELETE FROM services WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Service not found');
      } else {
        const idx = previewStore.services.findIndex((s) => s.id === id);
        if (idx === -1) throw new NotFoundError('Service not found');
        previewStore.services.splice(idx, 1);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'SERVICE_DELETE',
        resourceType: 'service',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export const servicesRoutes = router;
