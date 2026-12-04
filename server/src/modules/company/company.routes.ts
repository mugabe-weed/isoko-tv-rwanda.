import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { NotFoundError } from '../../middleware/errorHandler.ts';
import { validate } from '../../middleware/validation.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type {
  ClientPartnerRecord,
  CompanyProfileSectionRecord,
  TeamMemberRecord,
} from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

function parseJsonObject(val: unknown): Record<string, unknown> | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as Record<string, unknown>;
    } catch {
      return undefined;
    }
  }
  if (typeof val === 'object') return val as Record<string, unknown>;
  return undefined;
}

interface SectionRow extends RowDataPacket {
  id: string;
  section_key: string;
  title: string;
  subtitle: string | null;
  content: string;
  metadata_json: unknown;
  sort_order: number;
  is_published: number;
  updated_at: Date | string;
}

interface TeamRow extends RowDataPacket {
  id: string;
  name: string;
  role_title: string;
  department: string;
  bio: string;
  photo_url: string | null;
  sort_order: number;
  is_placeholder: number;
  is_published: number;
  created_at: Date | string;
}

interface ClientRow extends RowDataPacket {
  id: string;
  name: string;
  sector: string;
  website_url: string | null;
  logo_url: string | null;
  description: string;
  sort_order: number;
  is_placeholder: number;
  is_published: number;
  created_at: Date | string;
}

interface SettingRow extends RowDataPacket {
  setting_key: string;
  setting_value: string;
}

function mapSection(r: SectionRow): CompanyProfileSectionRecord {
  return {
    id: r.id,
    sectionKey: r.section_key,
    title: r.title,
    subtitle: r.subtitle,
    content: r.content,
    metadata: parseJsonObject(r.metadata_json),
    sortOrder: Number(r.sort_order),
    isPublished: Boolean(r.is_published),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

function mapTeam(r: TeamRow): TeamMemberRecord {
  return {
    id: r.id,
    name: r.name,
    roleTitle: r.role_title,
    department: r.department,
    bio: r.bio,
    photoUrl: r.photo_url,
    sortOrder: Number(r.sort_order),
    isPlaceholder: Boolean(r.is_placeholder),
    isPublished: Boolean(r.is_published),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function mapClient(r: ClientRow): ClientPartnerRecord {
  return {
    id: r.id,
    name: r.name,
    sector: r.sector,
    websiteUrl: r.website_url,
    logoUrl: r.logo_url,
    description: r.description,
    sortOrder: Number(r.sort_order),
    isPlaceholder: Boolean(r.is_placeholder),
    isPublished: Boolean(r.is_published),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

const router = Router();

// Public Site Settings / SEO / Homepage copy
router.get('/settings', async (_req, res, next) => {
  try {
    if (isDatabaseReady()) {
      const rows = await dbQuery<SettingRow[]>(
        'SELECT setting_key, setting_value FROM site_settings'
      );
      const settings: Record<string, string> = { ...previewStore.siteSettings };
      for (const r of rows) {
        settings[r.setting_key] = r.setting_value;
      }
      if (
        !settings.contact_phone ||
        /780\s*000\s*000|788\s*000\s*000|\(Placeholder\)/i.test(settings.contact_phone)
      ) {
        settings.contact_phone = '+250 788 366 317';
      }
      res.json({ ok: true, data: settings });
      return;
    }
    res.json({ ok: true, data: { ...previewStore.siteSettings } });
  } catch (err) {
    next(err);
  }
});

// Company Profile Sections
router.get('/profile', async (req, res, next) => {
  try {
    const includeAll = req.query.includeAll === 'true';
    let sections: CompanyProfileSectionRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<SectionRow[]>(
        'SELECT * FROM company_profile_sections ORDER BY sort_order ASC'
      );
      sections = rows.map(mapSection);
    } else {
      sections = [...previewStore.companyProfileSections].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!includeAll) {
      sections = sections.filter((s) => s.isPublished);
    }
    res.json({ ok: true, data: sections });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/profile/:sectionKey',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({
    body: z.object({
      title: z.string().trim().min(2).max(255),
      subtitle: z.string().trim().max(500).nullable().optional(),
      content: z.string().trim().min(5).max(15000),
      isPublished: z.boolean().optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      const { sectionKey } = req.params;
      const body = req.body;
      let updated: CompanyProfileSectionRecord | null = null;

      if (isDatabaseReady()) {
        const existing = await dbQuery<SectionRow[]>(
          'SELECT * FROM company_profile_sections WHERE section_key = ? LIMIT 1',
          [sectionKey]
        );
        if (existing[0]) {
          await dbExecute(
            `UPDATE company_profile_sections
             SET title = ?, subtitle = ?, content = ?, metadata_json = ?, is_published = ?, updated_by = ?
             WHERE section_key = ?`,
            [
              body.title,
              body.subtitle ?? existing[0].subtitle,
              body.content,
              body.metadata ? JSON.stringify(body.metadata) : existing[0].metadata_json ? JSON.stringify(parseJsonObject(existing[0].metadata_json)) : null,
              body.isPublished !== undefined ? (body.isPublished ? 1 : 0) : existing[0].is_published,
              req.authUser!.id,
              sectionKey,
            ]
          );
        } else {
          await dbExecute(
            `INSERT INTO company_profile_sections (id, section_key, title, subtitle, content, metadata_json, sort_order, is_published, updated_by)
             VALUES (?, ?, ?, ?, ?, ?, 99, ?, ?)`,
            [
              generateId('cp'),
              sectionKey,
              body.title,
              body.subtitle ?? null,
              body.content,
              body.metadata ? JSON.stringify(body.metadata) : null,
              body.isPublished !== false ? 1 : 0,
              req.authUser!.id,
            ]
          );
        }
        const rows = await dbQuery<SectionRow[]>(
          'SELECT * FROM company_profile_sections WHERE section_key = ? LIMIT 1',
          [sectionKey]
        );
        updated = rows[0] ? mapSection(rows[0]) : null;
      } else {
        const found = previewStore.companyProfileSections.find((s) => s.sectionKey === sectionKey);
        if (found) {
          found.title = body.title;
          if (body.subtitle !== undefined) found.subtitle = body.subtitle;
          found.content = body.content;
          if (body.isPublished !== undefined) found.isPublished = body.isPublished;
          if (body.metadata !== undefined) found.metadata = body.metadata;
          found.updatedAt = new Date().toISOString();
          updated = found;
        } else {
          const created: CompanyProfileSectionRecord = {
            id: generateId('cp'),
            sectionKey,
            title: body.title,
            subtitle: body.subtitle ?? null,
            content: body.content,
            metadata: body.metadata,
            sortOrder: previewStore.companyProfileSections.length + 1,
            isPublished: body.isPublished !== false,
            updatedAt: new Date().toISOString(),
          };
          previewStore.companyProfileSections.push(created);
          updated = created;
        }
      }

      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'COMPANY_PROFILE_UPDATE',
        resourceType: 'company_profile',
        resourceId: sectionKey,
        ipAddress: req.ip,
      });

      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Team Members
router.get('/team', async (req, res, next) => {
  try {
    const includeAll = req.query.includeAll === 'true';
    let items: TeamMemberRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<TeamRow[]>(
        'SELECT * FROM team_members ORDER BY sort_order ASC, created_at DESC'
      );
      items = rows.map(mapTeam);
    } else {
      items = [...previewStore.teamMembers].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!includeAll) items = items.filter((m) => m.isPublished);
    res.json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

const teamBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  roleTitle: z.string().trim().min(2).max(180),
  department: z.string().trim().min(2).max(120),
  bio: z.string().trim().min(5).max(3000),
  photoUrl: z.string().trim().max(512).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isPlaceholder: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

router.post(
  '/team',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: teamBodySchema }),
  async (req, res, next) => {
    try {
      const id = generateId('team');
      const b = req.body;
      let created: TeamMemberRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO team_members (id, name, role_title, department, bio, photo_url, sort_order, is_placeholder, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            b.name,
            b.roleTitle,
            b.department,
            b.bio,
            b.photoUrl ?? null,
            b.sortOrder ?? 10,
            b.isPlaceholder ? 1 : 0,
            b.isPublished !== false ? 1 : 0,
          ]
        );
        const rows = await dbQuery<TeamRow[]>('SELECT * FROM team_members WHERE id = ? LIMIT 1', [id]);
        created = mapTeam(rows[0]);
      } else {
        created = {
          id,
          name: b.name,
          roleTitle: b.roleTitle,
          department: b.department,
          bio: b.bio,
          photoUrl: b.photoUrl ?? null,
          sortOrder: b.sortOrder ?? previewStore.teamMembers.length + 1,
          isPlaceholder: Boolean(b.isPlaceholder),
          isPublished: b.isPublished !== false,
          createdAt: new Date().toISOString(),
        };
        previewStore.teamMembers.push(created);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'TEAM_CREATE',
        resourceType: 'team_member',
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
  '/team/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: teamBodySchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: TeamMemberRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<TeamRow[]>('SELECT * FROM team_members WHERE id = ? LIMIT 1', [id]);
        if (!existing[0]) throw new NotFoundError('Team member not found');
        const cur = existing[0];
        await dbExecute(
          `UPDATE team_members SET name=?, role_title=?, department=?, bio=?, photo_url=?, sort_order=?, is_placeholder=?, is_published=? WHERE id=?`,
          [
            b.name ?? cur.name,
            b.roleTitle ?? cur.role_title,
            b.department ?? cur.department,
            b.bio ?? cur.bio,
            b.photoUrl !== undefined ? b.photoUrl : cur.photo_url,
            b.sortOrder ?? cur.sort_order,
            b.isPlaceholder !== undefined ? (b.isPlaceholder ? 1 : 0) : cur.is_placeholder,
            b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : cur.is_published,
            id,
          ]
        );
        const rows = await dbQuery<TeamRow[]>('SELECT * FROM team_members WHERE id = ? LIMIT 1', [id]);
        updated = rows[0] ? mapTeam(rows[0]) : null;
      } else {
        const cur = previewStore.teamMembers.find((m) => m.id === id);
        if (!cur) throw new NotFoundError('Team member not found');
        Object.assign(cur, b);
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'TEAM_UPDATE',
        resourceType: 'team_member',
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
  '/team/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (isDatabaseReady()) {
        const resDel = await dbExecute('DELETE FROM team_members WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Team member not found');
      } else {
        const idx = previewStore.teamMembers.findIndex((m) => m.id === id);
        if (idx === -1) throw new NotFoundError('Team member not found');
        previewStore.teamMembers.splice(idx, 1);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'TEAM_DELETE',
        resourceType: 'team_member',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

// Clients & Partners
router.get('/partners', async (req, res, next) => {
  try {
    const includeAll = req.query.includeAll === 'true';
    let items: ClientPartnerRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<ClientRow[]>(
        'SELECT * FROM clients_partners ORDER BY sort_order ASC, created_at DESC'
      );
      items = rows.map(mapClient);
    } else {
      items = [...previewStore.clientsPartners].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!includeAll) items = items.filter((p) => p.isPublished);
    res.json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

const partnerBodySchema = z.object({
  name: z.string().trim().min(2).max(200),
  sector: z.string().trim().min(2).max(120),
  websiteUrl: z.string().trim().max(512).nullable().optional(),
  logoUrl: z.string().trim().max(512).nullable().optional(),
  description: z.string().trim().min(5).max(3000),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isPlaceholder: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

router.post(
  '/partners',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: partnerBodySchema }),
  async (req, res, next) => {
    try {
      const id = generateId('partner');
      const b = req.body;
      let created: ClientPartnerRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO clients_partners (id, name, sector, website_url, logo_url, description, sort_order, is_placeholder, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            b.name,
            b.sector,
            b.websiteUrl ?? null,
            b.logoUrl ?? null,
            b.description,
            b.sortOrder ?? 10,
            b.isPlaceholder ? 1 : 0,
            b.isPublished !== false ? 1 : 0,
          ]
        );
        const rows = await dbQuery<ClientRow[]>('SELECT * FROM clients_partners WHERE id = ? LIMIT 1', [id]);
        created = mapClient(rows[0]);
      } else {
        created = {
          id,
          name: b.name,
          sector: b.sector,
          websiteUrl: b.websiteUrl ?? null,
          logoUrl: b.logoUrl ?? null,
          description: b.description,
          sortOrder: b.sortOrder ?? previewStore.clientsPartners.length + 1,
          isPlaceholder: Boolean(b.isPlaceholder),
          isPublished: b.isPublished !== false,
          createdAt: new Date().toISOString(),
        };
        previewStore.clientsPartners.push(created);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'PARTNER_CREATE',
        resourceType: 'client_partner',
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
  '/partners/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: partnerBodySchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: ClientPartnerRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<ClientRow[]>('SELECT * FROM clients_partners WHERE id = ? LIMIT 1', [id]);
        if (!existing[0]) throw new NotFoundError('Client/Partner not found');
        const cur = existing[0];
        await dbExecute(
          `UPDATE clients_partners SET name=?, sector=?, website_url=?, logo_url=?, description=?, sort_order=?, is_placeholder=?, is_published=? WHERE id=?`,
          [
            b.name ?? cur.name,
            b.sector ?? cur.sector,
            b.websiteUrl !== undefined ? b.websiteUrl : cur.website_url,
            b.logoUrl !== undefined ? b.logoUrl : cur.logo_url,
            b.description ?? cur.description,
            b.sortOrder ?? cur.sort_order,
            b.isPlaceholder !== undefined ? (b.isPlaceholder ? 1 : 0) : cur.is_placeholder,
            b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : cur.is_published,
            id,
          ]
        );
        const rows = await dbQuery<ClientRow[]>('SELECT * FROM clients_partners WHERE id = ? LIMIT 1', [id]);
        updated = rows[0] ? mapClient(rows[0]) : null;
      } else {
        const cur = previewStore.clientsPartners.find((p) => p.id === id);
        if (!cur) throw new NotFoundError('Client/Partner not found');
        Object.assign(cur, b);
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'PARTNER_UPDATE',
        resourceType: 'client_partner',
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
  '/partners/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (isDatabaseReady()) {
        const resDel = await dbExecute('DELETE FROM clients_partners WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Client/Partner not found');
      } else {
        const idx = previewStore.clientsPartners.findIndex((p) => p.id === id);
        if (idx === -1) throw new NotFoundError('Client/Partner not found');
        previewStore.clientsPartners.splice(idx, 1);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'PARTNER_DELETE',
        resourceType: 'client_partner',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export const companyRoutes = router;
