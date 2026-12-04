import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import { BadRequestError, NotFoundError } from '../../middleware/errorHandler.ts';
import { publicFormRateLimiter } from '../../middleware/rateLimiter.ts';
import {
  castingDocumentUpload,
  handleMultipart,
  PRIVATE_CASTING_DIR,
  resolveConfinedUploadPath,
} from '../../middleware/upload.ts';
import { validate } from '../../middleware/validation.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type {
  ApplicationStatus,
  CastingApplicationRecord,
  CastingOpportunityRecord,
  CastingRoleType,
  TalentProfileRecord,
  TalentSpecialty,
} from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface OpportunityRow extends RowDataPacket {
  id: string;
  slug: string;
  title: string;
  role_type: CastingRoleType;
  category: string;
  location: string;
  deadline: string | null;
  description: string;
  requirements_json: unknown;
  compensation_info: string | null;
  is_placeholder: number;
  is_featured: number;
  status: 'open' | 'closed' | 'draft';
  created_at: Date | string;
}

interface TalentRow extends RowDataPacket {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  specialty: TalentSpecialty;
  bio: string;
  skills_json: unknown;
  portfolio_url: string | null;
  avatar_url: string | null;
  cv_file_path: string | null;
  portfolio_file_path: string | null;
  status: 'pending' | 'approved' | 'archived';
  is_public_showcase: number;
  is_placeholder: number;
  created_at: Date | string;
}

interface ApplicationRow extends RowDataPacket {
  id: string;
  opportunity_id: string;
  opportunity_title?: string | null;
  user_id: string | null;
  applicant_name: string;
  email: string;
  phone: string;
  location: string;
  cover_note: string;
  portfolio_url: string | null;
  cv_file_path: string | null;
  portfolio_file_path: string | null;
  tracking_code: string;
  status: ApplicationStatus;
  reviewer_notes: string | null;
  created_at: Date | string;
}

function parseStrings(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function mapOpp(r: OpportunityRow): CastingOpportunityRecord {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    roleType: r.role_type,
    category: r.category,
    location: r.location,
    deadline: r.deadline,
    description: r.description,
    requirements: parseStrings(r.requirements_json),
    compensationInfo: r.compensation_info,
    isPlaceholder: Boolean(r.is_placeholder),
    isFeatured: Boolean(r.is_featured),
    status: r.status,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function mapTalentAdmin(r: TalentRow): TalentProfileRecord {
  return {
    id: r.id,
    userId: r.user_id,
    fullName: r.full_name,
    email: r.email,
    phone: r.phone,
    location: r.location,
    specialty: r.specialty,
    bio: r.bio,
    skills: parseStrings(r.skills_json),
    portfolioUrl: r.portfolio_url,
    avatarUrl: r.avatar_url,
    cvFilePath: r.cv_file_path,
    portfolioFilePath: r.portfolio_file_path,
    status: r.status,
    isPublicShowcase: Boolean(r.is_public_showcase),
    isPlaceholder: Boolean(r.is_placeholder),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function toPublicTalent(t: TalentProfileRecord): Omit<TalentProfileRecord, 'email' | 'phone' | 'cvFilePath' | 'portfolioFilePath'> {
  return {
    id: t.id,
    fullName: t.fullName,
    location: t.location,
    specialty: t.specialty,
    bio: t.bio,
    skills: t.skills,
    portfolioUrl: t.portfolioUrl,
    avatarUrl: t.avatarUrl,
    status: t.status,
    isPublicShowcase: t.isPublicShowcase,
    isPlaceholder: t.isPlaceholder,
    createdAt: t.createdAt,
  };
}

function mapApplication(r: ApplicationRow): CastingApplicationRecord {
  return {
    id: r.id,
    opportunityId: r.opportunity_id,
    opportunityTitle: r.opportunity_title ?? undefined,
    userId: r.user_id,
    applicantName: r.applicant_name,
    email: r.email,
    phone: r.phone,
    location: r.location,
    coverNote: r.cover_note,
    portfolioUrl: r.portfolio_url,
    cvFilePath: r.cv_file_path,
    portfolioFilePath: r.portfolio_file_path,
    trackingCode: r.tracking_code,
    status: r.status,
    reviewerNotes: r.reviewer_notes,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

const opportunitySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(255),
  roleType: z.enum(['actor', 'model', 'photographer', 'filmmaker', 'voice_talent', 'crew']),
  category: z.string().trim().min(2).max(120),
  location: z.string().trim().max(160).optional(),
  deadline: z.string().trim().max(64).nullable().optional(),
  description: z.string().trim().min(10).max(15000),
  requirements: z.array(z.string().trim().min(2).max(300)).min(1).max(20),
  compensationInfo: z.string().trim().max(255).nullable().optional(),
  isPlaceholder: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  status: z.enum(['open', 'closed', 'draft']).optional(),
});

const router = Router();

// --- Public Casting Opportunities ---
router.get('/opportunities', optionalAuth, async (req, res, next) => {
  try {
    const roleType = typeof req.query.roleType === 'string' ? req.query.roleType : '';
    const statusParam = typeof req.query.status === 'string' ? req.query.status : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const isStaff = Boolean(
      req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'].includes(r))
    );

    let items: CastingOpportunityRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<OpportunityRow[]>(
        'SELECT * FROM casting_opportunities ORDER BY is_featured DESC, created_at DESC'
      );
      items = rows.map(mapOpp);
    } else {
      items = [...previewStore.castingOpportunities];
    }

    if (!isStaff || req.query.includeDrafts !== 'true') {
      items = items.filter((o) => o.status !== 'draft');
    }
    if (statusParam && statusParam !== 'all') {
      items = items.filter((o) => o.status === statusParam);
    }
    if (roleType && roleType !== 'all') {
      items = items.filter((o) => o.roleType === roleType);
    }
    if (q) {
      items = items.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q) ||
          o.category.toLowerCase().includes(q)
      );
    }
    res.json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.get('/opportunities/:slug', optionalAuth, async (req, res, next) => {
  try {
    const { slug } = req.params;
    const isStaff = Boolean(
      req.authUser?.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'].includes(r))
    );
    let item: CastingOpportunityRecord | undefined;
    if (isDatabaseReady()) {
      const rows = await dbQuery<OpportunityRow[]>(
        'SELECT * FROM casting_opportunities WHERE slug = ? OR id = ? LIMIT 1',
        [slug, slug]
      );
      item = rows[0] ? mapOpp(rows[0]) : undefined;
    } else {
      item = previewStore.castingOpportunities.find((o) => o.slug === slug || o.id === slug);
    }
    if (!item || (item.status === 'draft' && !isStaff)) {
      throw new NotFoundError('Casting opportunity not found');
    }
    res.json({ ok: true, data: item });
  } catch (err) {
    next(err);
  }
});

// Admin Opportunity CRUD
router.post(
  '/opportunities',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: opportunitySchema }),
  async (req, res, next) => {
    try {
      const id = generateId('opp');
      const b = req.body;
      let created: CastingOpportunityRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO casting_opportunities (id, slug, title, role_type, category, location, deadline, description, requirements_json, compensation_info, is_placeholder, is_featured, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            b.slug,
            b.title,
            b.roleType,
            b.category,
            b.location || 'Kigali, Rwanda',
            b.deadline ?? null,
            b.description,
            JSON.stringify(b.requirements),
            b.compensationInfo ?? null,
            b.isPlaceholder ? 1 : 0,
            b.isFeatured ? 1 : 0,
            b.status || 'open',
          ]
        );
        const rows = await dbQuery<OpportunityRow[]>(
          'SELECT * FROM casting_opportunities WHERE id = ? LIMIT 1',
          [id]
        );
        created = mapOpp(rows[0]);
      } else {
        created = {
          id,
          slug: b.slug,
          title: b.title,
          roleType: b.roleType,
          category: b.category,
          location: b.location || 'Kigali, Rwanda',
          deadline: b.deadline ?? null,
          description: b.description,
          requirements: b.requirements,
          compensationInfo: b.compensationInfo ?? null,
          isPlaceholder: Boolean(b.isPlaceholder),
          isFeatured: Boolean(b.isFeatured),
          status: b.status || 'open',
          createdAt: new Date().toISOString(),
        };
        previewStore.castingOpportunities.unshift(created);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'CASTING_OPPORTUNITY_CREATE',
        resourceType: 'casting_opportunity',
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
  '/opportunities/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  validate({ body: opportunitySchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: CastingOpportunityRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<OpportunityRow[]>(
          'SELECT * FROM casting_opportunities WHERE id = ? LIMIT 1',
          [id]
        );
        if (!existing[0]) throw new NotFoundError('Casting opportunity not found');
        const cur = mapOpp(existing[0]);
        await dbExecute(
          `UPDATE casting_opportunities SET slug=?, title=?, role_type=?, category=?, location=?, deadline=?, description=?, requirements_json=?, compensation_info=?, is_placeholder=?, is_featured=?, status=? WHERE id=?`,
          [
            b.slug ?? cur.slug,
            b.title ?? cur.title,
            b.roleType ?? cur.roleType,
            b.category ?? cur.category,
            b.location ?? cur.location,
            b.deadline !== undefined ? b.deadline : cur.deadline ?? null,
            b.description ?? cur.description,
            JSON.stringify(b.requirements ?? cur.requirements),
            b.compensationInfo !== undefined ? b.compensationInfo : cur.compensationInfo ?? null,
            b.isPlaceholder !== undefined ? (b.isPlaceholder ? 1 : 0) : cur.isPlaceholder ? 1 : 0,
            b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : cur.isFeatured ? 1 : 0,
            b.status ?? cur.status,
            id,
          ]
        );
        const rows = await dbQuery<OpportunityRow[]>(
          'SELECT * FROM casting_opportunities WHERE id = ? LIMIT 1',
          [id]
        );
        updated = rows[0] ? mapOpp(rows[0]) : null;
      } else {
        const cur = previewStore.castingOpportunities.find((o) => o.id === id);
        if (!cur) throw new NotFoundError('Casting opportunity not found');
        Object.assign(cur, b);
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'CASTING_OPPORTUNITY_UPDATE',
        resourceType: 'casting_opportunity',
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
  '/opportunities/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (isDatabaseReady()) {
        const resDel = await dbExecute('DELETE FROM casting_opportunities WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Casting opportunity not found');
      } else {
        const idx = previewStore.castingOpportunities.findIndex((o) => o.id === id);
        if (idx === -1) throw new NotFoundError('Casting opportunity not found');
        previewStore.castingOpportunities.splice(idx, 1);
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'CASTING_OPPORTUNITY_DELETE',
        resourceType: 'casting_opportunity',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

// --- Public Approved Talent Showcase (PII-stripped) ---
router.get('/talents', async (req, res, next) => {
  try {
    const specialty = typeof req.query.specialty === 'string' ? req.query.specialty : '';
    let items: TalentProfileRecord[];
    if (isDatabaseReady()) {
      const rows = await dbQuery<TalentRow[]>(
        `SELECT * FROM talent_profiles WHERE status = 'approved' AND is_public_showcase = 1 ORDER BY created_at DESC`
      );
      items = rows.map(mapTalentAdmin);
    } else {
      items = previewStore.talentProfiles.filter(
        (t) => t.status === 'approved' && t.isPublicShowcase
      );
    }
    if (specialty && specialty !== 'all') {
      items = items.filter((t) => t.specialty === specialty);
    }
    res.json({ ok: true, data: items.map(toPublicTalent) });
  } catch (err) {
    next(err);
  }
});

const talentRegistrationSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(6).max(60),
  location: z.string().trim().min(2).max(160).default('Kigali, Rwanda'),
  specialty: z.enum(['actor', 'model', 'photographer', 'filmmaker', 'editor', 'animator', 'voice_talent']),
  bio: z.string().trim().min(15).max(3000),
  skills: z.union([z.array(z.string().trim().max(80)), z.string().max(500)]).optional(),
  portfolioUrl: z
    .string()
    .trim()
    .max(512)
    .optional()
    .refine((val) => !val || /^https?:\/\//i.test(val), {
      message: 'Portfolio URL must start with http:// or https://',
    }),
  website: z.string().max(200).optional(),
});

// Public Talent Registration (multipart or JSON)
router.post(
  '/talents',
  publicFormRateLimiter,
  optionalAuth,
  handleMultipart(
    castingDocumentUpload.fields([
      { name: 'cv', maxCount: 1 },
      { name: 'portfolioFile', maxCount: 1 },
    ])
  ),
  async (req, res, next) => {
    try {
      if (typeof req.body?.website === 'string' && req.body.website.trim().length > 0) {
        res.status(200).json({ ok: true, data: { ignored: true } });
        return;
      }

      const parsed = talentRegistrationSchema.parse(req.body);
      const skills = Array.isArray(parsed.skills)
        ? parsed.skills.filter(Boolean)
        : parseStrings(parsed.skills);

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const cvFile = files?.cv?.[0];
      const portfolioFile = files?.portfolioFile?.[0];
      const cvFilePath = cvFile ? path.basename(cvFile.filename) : null;
      const portfolioFilePath = portfolioFile ? path.basename(portfolioFile.filename) : null;

      const id = generateId('tal');
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO talent_profiles
            (id, user_id, full_name, email, phone, location, specialty, bio, skills_json, portfolio_url, cv_file_path, portfolio_file_path, status, is_public_showcase, is_placeholder)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, 0)`,
          [
            id,
            req.authUser?.id ?? null,
            parsed.fullName,
            parsed.email,
            parsed.phone,
            parsed.location,
            parsed.specialty,
            parsed.bio,
            JSON.stringify(skills),
            parsed.portfolioUrl || null,
            cvFilePath,
            portfolioFilePath,
          ]
        );
      } else {
        previewStore.talentProfiles.unshift({
          id,
          userId: req.authUser?.id ?? null,
          fullName: parsed.fullName,
          email: parsed.email,
          phone: parsed.phone,
          location: parsed.location,
          specialty: parsed.specialty,
          bio: parsed.bio,
          skills,
          portfolioUrl: parsed.portfolioUrl || null,
          cvFilePath,
          portfolioFilePath,
          status: 'pending',
          isPublicShowcase: false,
          isPlaceholder: false,
          createdAt: new Date().toISOString(),
        });
      }

      res.status(201).json({
        ok: true,
        data: {
          id,
          status: 'pending',
          cvUploaded: Boolean(cvFilePath),
          portfolioFileUploaded: Boolean(portfolioFilePath),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Admin Talent Review & Moderation
router.get(
  '/admin/talents',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  async (_req, res, next) => {
    try {
      let items: TalentProfileRecord[];
      if (isDatabaseReady()) {
        const rows = await dbQuery<TalentRow[]>(
          'SELECT * FROM talent_profiles ORDER BY created_at DESC LIMIT 300'
        );
        items = rows.map(mapTalentAdmin);
      } else {
        items = [...previewStore.talentProfiles];
      }
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/talents/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z.object({
      status: z.enum(['pending', 'approved', 'archived']).optional(),
      isPublicShowcase: z.boolean().optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: TalentProfileRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<TalentRow[]>('SELECT * FROM talent_profiles WHERE id = ? LIMIT 1', [id]);
        if (!existing[0]) throw new NotFoundError('Talent profile not found');
        const cur = existing[0];
        await dbExecute(
          'UPDATE talent_profiles SET status = ?, is_public_showcase = ? WHERE id = ?',
          [
            b.status ?? cur.status,
            b.isPublicShowcase !== undefined ? (b.isPublicShowcase ? 1 : 0) : cur.is_public_showcase,
            id,
          ]
        );
        const rows = await dbQuery<TalentRow[]>('SELECT * FROM talent_profiles WHERE id = ? LIMIT 1', [id]);
        updated = rows[0] ? mapTalentAdmin(rows[0]) : null;
      } else {
        const cur = previewStore.talentProfiles.find((t) => t.id === id);
        if (!cur) throw new NotFoundError('Talent profile not found');
        if (b.status) cur.status = b.status;
        if (b.isPublicShowcase !== undefined) cur.isPublicShowcase = b.isPublicShowcase;
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'TALENT_UPDATE',
        resourceType: 'talent_profile',
        resourceId: id,
        metadata: b,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/talents/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (isDatabaseReady()) {
        const resDel = await dbExecute('DELETE FROM talent_profiles WHERE id = ?', [id]);
        if (resDel.affectedRows === 0) throw new NotFoundError('Talent profile not found');
      } else {
        const idx = previewStore.talentProfiles.findIndex((t) => t.id === id);
        if (idx === -1) throw new NotFoundError('Talent profile not found');
        previewStore.talentProfiles.splice(idx, 1);
      }
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

// --- Casting Applications ---
const applicationSchema = z.object({
  opportunityId: z.string().trim().min(2).max(64),
  applicantName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(6).max(60),
  location: z.string().trim().min(2).max(160).default('Kigali, Rwanda'),
  coverNote: z.string().trim().min(10).max(5000),
  portfolioUrl: z
    .string()
    .trim()
    .max(512)
    .optional()
    .refine((val) => !val || /^https?:\/\//i.test(val), {
      message: 'Portfolio URL must start with http:// or https://',
    }),
  website: z.string().max(200).optional(),
});

router.post(
  '/applications',
  publicFormRateLimiter,
  optionalAuth,
  handleMultipart(
    castingDocumentUpload.fields([
      { name: 'cv', maxCount: 1 },
      { name: 'portfolioFile', maxCount: 1 },
    ])
  ),
  async (req, res, next) => {
    try {
      if (typeof req.body?.website === 'string' && req.body.website.trim().length > 0) {
        res.status(200).json({ ok: true, data: { ignored: true } });
        return;
      }

      const parsed = applicationSchema.parse(req.body);
      let opportunity: CastingOpportunityRecord | undefined;
      if (isDatabaseReady()) {
        const oppRows = await dbQuery<OpportunityRow[]>(
          'SELECT * FROM casting_opportunities WHERE id = ? LIMIT 1',
          [parsed.opportunityId]
        );
        opportunity = oppRows[0] ? mapOpp(oppRows[0]) : undefined;
      } else {
        opportunity = previewStore.castingOpportunities.find((o) => o.id === parsed.opportunityId);
      }

      if (!opportunity) {
        throw new NotFoundError('Casting opportunity not found');
      }
      if (opportunity.status !== 'open') {
        throw new BadRequestError('This casting opportunity is not currently accepting applications');
      }

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const cvFile = files?.cv?.[0];
      const portfolioFile = files?.portfolioFile?.[0];
      const cvFilePath = cvFile ? path.basename(cvFile.filename) : null;
      const portfolioFilePath = portfolioFile ? path.basename(portfolioFile.filename) : null;

      const id = generateId('app');
      const trackingCode = `ISOKO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO casting_applications
            (id, opportunity_id, user_id, applicant_name, email, phone, location, cover_note, portfolio_url, cv_file_path, portfolio_file_path, tracking_code, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
          [
            id,
            opportunity.id,
            req.authUser?.id ?? null,
            parsed.applicantName,
            parsed.email,
            parsed.phone,
            parsed.location,
            parsed.coverNote,
            parsed.portfolioUrl || null,
            cvFilePath,
            portfolioFilePath,
            trackingCode,
          ]
        );
      } else {
        previewStore.castingApplications.unshift({
          id,
          opportunityId: opportunity.id,
          opportunityTitle: opportunity.title,
          userId: req.authUser?.id ?? null,
          applicantName: parsed.applicantName,
          email: parsed.email,
          phone: parsed.phone,
          location: parsed.location,
          coverNote: parsed.coverNote,
          portfolioUrl: parsed.portfolioUrl || null,
          cvFilePath,
          portfolioFilePath,
          trackingCode,
          status: 'submitted',
          createdAt: new Date().toISOString(),
        });
      }

      res.status(201).json({
        ok: true,
        data: {
          id,
          trackingCode,
          opportunityTitle: opportunity.title,
          status: 'submitted',
          cvUploaded: Boolean(cvFilePath),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Public Tracking Lookup (requires BOTH matching trackingCode AND applicant email)
router.get('/applications/track', publicFormRateLimiter, async (req, res, next) => {
  try {
    const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!code || !email) {
      throw new BadRequestError('Both tracking code and applicant email are required');
    }

    let match: { trackingCode: string; status: ApplicationStatus; opportunityTitle?: string; createdAt: string } | null = null;
    if (isDatabaseReady()) {
      const rows = await dbQuery<ApplicationRow[]>(
        `SELECT ca.*, co.title AS opportunity_title
         FROM casting_applications ca
         LEFT JOIN casting_opportunities co ON co.id = ca.opportunity_id
         WHERE UPPER(ca.tracking_code) = ? AND LOWER(ca.email) = ?
         LIMIT 1`,
        [code, email]
      );
      if (rows[0]) {
        match = {
          trackingCode: rows[0].tracking_code,
          status: rows[0].status,
          opportunityTitle: rows[0].opportunity_title ?? undefined,
          createdAt: new Date(rows[0].created_at).toISOString(),
        };
      }
    } else {
      const found = previewStore.castingApplications.find(
        (a) => a.trackingCode.toUpperCase() === code && a.email.toLowerCase() === email
      );
      if (found) {
        match = {
          trackingCode: found.trackingCode,
          status: found.status,
          opportunityTitle: found.opportunityTitle,
          createdAt: found.createdAt,
        };
      }
    }

    if (!match) {
      throw new NotFoundError('No matching application found for that tracking code and email');
    }

    res.json({ ok: true, data: match });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/admin/applications',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  async (_req, res, next) => {
    try {
      let items: CastingApplicationRecord[];
      if (isDatabaseReady()) {
        const rows = await dbQuery<ApplicationRow[]>(
          `SELECT ca.*, co.title AS opportunity_title
           FROM casting_applications ca
           LEFT JOIN casting_opportunities co ON co.id = ca.opportunity_id
           ORDER BY ca.created_at DESC LIMIT 300`
        );
        items = rows.map(mapApplication);
      } else {
        items = [...previewStore.castingApplications];
      }
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/applications/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z.object({
      status: z.enum(['submitted', 'shortlisted', 'audition', 'selected', 'rejected']),
      reviewerNotes: z.string().trim().max(2000).nullable().optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body;
      let updated: CastingApplicationRecord | null = null;
      if (isDatabaseReady()) {
        const existing = await dbQuery<ApplicationRow[]>(
          'SELECT * FROM casting_applications WHERE id = ? LIMIT 1',
          [id]
        );
        if (!existing[0]) throw new NotFoundError('Application not found');
        await dbExecute(
          'UPDATE casting_applications SET status = ?, reviewer_notes = ? WHERE id = ?',
          [b.status, b.reviewerNotes !== undefined ? b.reviewerNotes : existing[0].reviewer_notes, id]
        );
        const rows = await dbQuery<ApplicationRow[]>(
          `SELECT ca.*, co.title AS opportunity_title
           FROM casting_applications ca
           LEFT JOIN casting_opportunities co ON co.id = ca.opportunity_id
           WHERE ca.id = ? LIMIT 1`,
          [id]
        );
        updated = rows[0] ? mapApplication(rows[0]) : null;
      } else {
        const cur = previewStore.castingApplications.find((a) => a.id === id);
        if (!cur) throw new NotFoundError('Application not found');
        cur.status = b.status;
        if (b.reviewerNotes !== undefined) cur.reviewerNotes = b.reviewerNotes;
        updated = cur;
      }
      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'CASTING_APPLICATION_STATUS',
        resourceType: 'casting_application',
        resourceId: id,
        metadata: { status: b.status },
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Protected Staff File Download for Applicant CVs / Private Portfolios
router.get(
  '/files/:storedName',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  (req, res, next) => {
    try {
      const confined = resolveConfinedUploadPath(PRIVATE_CASTING_DIR, req.params.storedName);
      if (!confined || !fs.existsSync(confined)) {
        throw new NotFoundError('Uploaded document not found');
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.download(confined, path.basename(confined));
    } catch (err) {
      next(err);
    }
  }
);

export const castingRoutes = router;
