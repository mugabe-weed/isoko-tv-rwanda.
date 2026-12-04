import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import {
  dbExecute,
  dbQuery,
  isDatabaseReady,
  withTransaction,
} from '../../config/database.ts';
import { env } from '../../config/environment.ts';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth.ts';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../middleware/errorHandler.ts';
import { publicFormRateLimiter } from '../../middleware/rateLimiter.ts';
import {
  handleMultipart,
  inquiryAttachmentUpload,
  PRIVATE_INQUIRY_DIR,
  resolveConfinedUploadPath,
} from '../../middleware/upload.ts';
import { validate } from '../../middleware/validation.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { sendMailIfConfigured, type EmailDeliveryStatus } from '../../services/mailerService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type {
  ServiceInquiryAttachmentRecord,
  ServiceInquiryHistoryRecord,
  ServiceInquiryRecord,
  ServiceInquiryStatus,
} from '../../types/index.ts';
import { generateId, sha256 } from '../../utils/crypto.ts';

const INQUIRY_STATUSES = [
  'NEW',
  'REVIEWING',
  'CONTACTED',
  'QUOTATION_SENT',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
] as const;

interface InquiryRow extends RowDataPacket {
  id: string;
  reference_code: string;
  service_slug: string;
  service_title: string;
  full_name: string;
  organization: string | null;
  email: string;
  phone: string;
  project_title: string;
  summary: string;
  details_json: unknown;
  estimated_budget: string | null;
  expected_date: string | null;
  location: string | null;
  status: ServiceInquiryStatus;
  internal_notes: string | null;
  email_delivery_status: EmailDeliveryStatus;
  customer_email_status: EmailDeliveryStatus;
  submission_fingerprint: string;
  created_at: Date | string;
  updated_at: Date | string;
}

interface AttachmentRow extends RowDataPacket {
  id: string;
  inquiry_id: string;
  original_name: string;
  stored_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: Date | string;
}

interface HistoryRow extends RowDataPacket {
  id: string;
  inquiry_id: string;
  action: string;
  previous_status: ServiceInquiryStatus | null;
  new_status: ServiceInquiryStatus;
  note: string | null;
  actor_user_id: string | null;
  actor_email: string | null;
  created_at: Date | string;
}

interface ServiceLookupRow extends RowDataPacket {
  slug: string;
  title: string;
}

function parseJsonObject(val: unknown): Record<string, unknown> {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  if (typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

function mapAttachment(r: AttachmentRow): ServiceInquiryAttachmentRecord {
  return {
    id: r.id,
    inquiryId: r.inquiry_id,
    originalName: r.original_name,
    storedName: r.stored_name,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function mapHistory(r: HistoryRow): ServiceInquiryHistoryRecord {
  return {
    id: r.id,
    inquiryId: r.inquiry_id,
    action: r.action,
    previousStatus: r.previous_status,
    newStatus: r.new_status,
    note: r.note,
    actorUserId: r.actor_user_id,
    actorEmail: r.actor_email,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function mapInquiry(
  r: InquiryRow,
  attachments: ServiceInquiryAttachmentRecord[],
  history: ServiceInquiryHistoryRecord[]
): ServiceInquiryRecord {
  return {
    id: r.id,
    referenceCode: r.reference_code,
    serviceSlug: r.service_slug,
    serviceTitle: r.service_title,
    fullName: r.full_name,
    organization: r.organization,
    email: r.email,
    phone: r.phone,
    projectTitle: r.project_title,
    summary: r.summary,
    details: parseJsonObject(r.details_json),
    estimatedBudget: r.estimated_budget,
    expectedDate: r.expected_date,
    location: r.location,
    status: r.status,
    internalNotes: r.internal_notes,
    emailDeliveryStatus: r.email_delivery_status,
    customerEmailStatus: r.customer_email_status,
    submissionFingerprint: r.submission_fingerprint,
    attachments,
    history,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

async function cleanupUploadedFiles(files: Express.Multer.File[]): Promise<void> {
  await Promise.all(
    files.map(async (f) => {
      try {
        if (f.path) {
          await fs.promises.unlink(f.path);
        }
      } catch {
        // Ignore missing temp files
      }
    })
  );
}

const optionalTrimmed = (max = 2000) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().max(max).optional()
  );

const optionalHttpUrl = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z
    .string()
    .trim()
    .max(512)
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
          return false;
        }
      },
      { message: 'Website URL must start with http:// or https://' }
    )
    .optional()
);

const phoneField = z
  .string()
  .trim()
  .min(7, 'Phone number is required')
  .max(60)
  .refine((val) => val.replace(/\D/g, '').length >= 7, {
    message: 'Please enter a valid phone number with at least 7 digits',
  });

const baseSchema = z.object({
  serviceSlug: z.string().trim().min(2).max(140),
  fullName: z.string().trim().min(2, 'Full name is required').max(160),
  organization: optionalTrimmed(200),
  email: z.string().trim().email('Please enter a valid email address').max(255),
  phone: phoneField,
  estimatedBudget: optionalTrimmed(160),
});

const videoProductionSchema = baseSchema.extend({
  videoType: z.string().trim().min(2, 'Please select the type of video production').max(140),
  projectTitle: z.string().trim().min(2, 'Project title is required').max(255),
  projectDescription: z.string().trim().min(10, 'Please provide a project description (min 10 chars)').max(10000),
  intendedAudience: z.string().trim().min(2, 'Intended audience is required').max(300),
  projectLocation: z.string().trim().min(2, 'Project location is required').max(200),
  expectedProductionDate: z.string().trim().min(2, 'Expected production date is required').max(120),
  additionalRequirements: optionalTrimmed(4000),
});

const photographySchema = baseSchema.extend({
  photographyType: z.string().trim().min(2, 'Please select photography type').max(140),
  eventOrProjectName: z.string().trim().min(2, 'Event or project name is required').max(255),
  expectedPhotographsOrCoverage: z
    .string()
    .trim()
    .min(2, 'Please describe expected photographs or coverage requirements')
    .max(500),
  projectLocation: z.string().trim().min(2, 'Project location is required').max(200),
  photographyDate: z.string().trim().min(2, 'Photography date is required').max(120),
  additionalInstructions: optionalTrimmed(4000),
});

const filmDocumentarySchema = baseSchema.extend({
  productionType: z.string().trim().min(2, 'Please select production type').max(140),
  filmTitle: z.string().trim().min(2, 'Film or documentary title is required').max(255),
  projectConcept: z.string().trim().min(10, 'Project concept is required (min 10 chars)').max(10000),
  expectedDuration: z.string().trim().min(2, 'Expected duration is required').max(120),
  productionLocation: z.string().trim().min(2, 'Production location is required').max(200),
  expectedTimeline: z.string().trim().min(2, 'Expected production timeline is required').max(160),
  requiredServices: z.preprocess(
    (val) => {
      if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) return parsed.map((s) => String(s).trim()).filter(Boolean);
        } catch {
          return val
            .split(/[,\n]/)
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
      return [];
    },
    z.array(z.string().min(2).max(120)).min(1, 'Please select at least one required production service')
  ),
});

const animationSchema = baseSchema.extend({
  animationType: z.string().trim().min(2, 'Please select animation type').max(140),
  projectTitle: z.string().trim().min(2, 'Project title is required').max(255),
  ideaDescription: z.string().trim().min(10, 'Please describe your idea (min 10 chars)').max(10000),
  expectedDuration: z.string().trim().min(2, 'Expected video duration is required').max(120),
  preferredVisualStyle: z.string().trim().min(2, 'Preferred visual style is required').max(300),
  expectedDeliveryDate: z.string().trim().min(2, 'Expected delivery date is required').max(120),
});

const graphicDesignSchema = baseSchema.extend({
  designServiceRequired: z.string().trim().min(2, 'Please select design service required').max(160),
  projectTitle: optionalTrimmed(255),
  projectDescription: z.string().trim().min(10, 'Project description is required (min 10 chars)').max(10000),
  brandInformation: z.string().trim().min(5, 'Brand information is required').max(4000),
  requiredDeliverables: z.string().trim().min(3, 'Required deliverables are required').max(2000),
  expectedDeadline: z.string().trim().min(2, 'Expected deadline is required').max(120),
});

const digitalMediaSchema = baseSchema.extend({
  communicationServiceRequired: z
    .string()
    .trim()
    .min(2, 'Please select required communication service')
    .max(160),
  projectTitle: optionalTrimmed(255),
  organizationWebsite: optionalHttpUrl,
  socialMediaLinks: optionalTrimmed(1000),
  projectObjectives: z.string().trim().min(10, 'Project objectives are required (min 10 chars)').max(10000),
  targetAudience: z.string().trim().min(2, 'Target audience is required').max(300),
  expectedDuration: z.string().trim().min(2, 'Expected duration is required').max(120),
  additionalRequirements: optionalTrimmed(4000),
});

const genericServiceSchema = baseSchema.extend({
  projectTitle: z.string().trim().min(2, 'Project title is required').max(255),
  projectDescription: z.string().trim().min(10, 'Project description is required (min 10 chars)').max(10000),
  expectedDate: optionalTrimmed(120),
  location: optionalTrimmed(200),
  additionalRequirements: optionalTrimmed(4000),
});

interface NormalizedInquiryPayload {
  serviceSlug: string;
  fullName: string;
  organization: string | null;
  email: string;
  phone: string;
  projectTitle: string;
  summary: string;
  estimatedBudget: string | null;
  expectedDate: string | null;
  location: string | null;
  details: Record<string, unknown>;
}

function validateAndNormalizePayload(raw: Record<string, unknown>): NormalizedInquiryPayload {
  const serviceSlug = typeof raw.serviceSlug === 'string' ? raw.serviceSlug.trim() : '';
  if (!serviceSlug) {
    throw new BadRequestError('serviceSlug is required');
  }

  switch (serviceSlug) {
    case 'video-production': {
      const p = videoProductionSchema.parse(raw);
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: p.projectTitle,
        summary: p.projectDescription,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.expectedProductionDate,
        location: p.projectLocation,
        details: {
          videoType: p.videoType,
          projectTitle: p.projectTitle,
          projectDescription: p.projectDescription,
          intendedAudience: p.intendedAudience,
          projectLocation: p.projectLocation,
          expectedProductionDate: p.expectedProductionDate,
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
          ...(p.additionalRequirements ? { additionalRequirements: p.additionalRequirements } : {}),
        },
      };
    }
    case 'photography': {
      const p = photographySchema.parse(raw);
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: p.eventOrProjectName,
        summary: `${p.photographyType}: ${p.expectedPhotographsOrCoverage}`,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.photographyDate,
        location: p.projectLocation,
        details: {
          photographyType: p.photographyType,
          eventOrProjectName: p.eventOrProjectName,
          expectedPhotographsOrCoverage: p.expectedPhotographsOrCoverage,
          projectLocation: p.projectLocation,
          photographyDate: p.photographyDate,
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
          ...(p.additionalInstructions ? { additionalInstructions: p.additionalInstructions } : {}),
        },
      };
    }
    case 'film-documentary': {
      const p = filmDocumentarySchema.parse(raw);
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: p.filmTitle,
        summary: p.projectConcept,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.expectedTimeline,
        location: p.productionLocation,
        details: {
          productionType: p.productionType,
          filmTitle: p.filmTitle,
          projectConcept: p.projectConcept,
          expectedDuration: p.expectedDuration,
          productionLocation: p.productionLocation,
          expectedTimeline: p.expectedTimeline,
          requiredServices: p.requiredServices,
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
        },
      };
    }
    case 'animation-motion-graphics': {
      const p = animationSchema.parse(raw);
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: p.projectTitle,
        summary: p.ideaDescription,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.expectedDeliveryDate,
        location: null,
        details: {
          animationType: p.animationType,
          projectTitle: p.projectTitle,
          ideaDescription: p.ideaDescription,
          expectedDuration: p.expectedDuration,
          preferredVisualStyle: p.preferredVisualStyle,
          expectedDeliveryDate: p.expectedDeliveryDate,
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
        },
      };
    }
    case 'graphic-design-branding': {
      const p = graphicDesignSchema.parse(raw);
      const title = p.projectTitle || `${p.designServiceRequired}${p.organization ? ` – ${p.organization}` : ''}`;
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: title,
        summary: p.projectDescription,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.expectedDeadline,
        location: null,
        details: {
          designServiceRequired: p.designServiceRequired,
          projectDescription: p.projectDescription,
          brandInformation: p.brandInformation,
          requiredDeliverables: p.requiredDeliverables,
          expectedDeadline: p.expectedDeadline,
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
        },
      };
    }
    case 'digital-media-communication': {
      const p = digitalMediaSchema.parse(raw);
      const title =
        p.projectTitle ||
        `${p.communicationServiceRequired}${p.organization ? ` – ${p.organization}` : ''}`;
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: title,
        summary: p.projectObjectives,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.expectedDuration,
        location: null,
        details: {
          communicationServiceRequired: p.communicationServiceRequired,
          ...(p.organizationWebsite ? { organizationWebsite: p.organizationWebsite } : {}),
          ...(p.socialMediaLinks ? { socialMediaLinks: p.socialMediaLinks } : {}),
          projectObjectives: p.projectObjectives,
          targetAudience: p.targetAudience,
          expectedDuration: p.expectedDuration,
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
          ...(p.additionalRequirements ? { additionalRequirements: p.additionalRequirements } : {}),
        },
      };
    }
    default: {
      const p = genericServiceSchema.parse(raw);
      return {
        serviceSlug,
        fullName: p.fullName,
        organization: p.organization ?? null,
        email: p.email,
        phone: p.phone,
        projectTitle: p.projectTitle,
        summary: p.projectDescription,
        estimatedBudget: p.estimatedBudget ?? null,
        expectedDate: p.expectedDate ?? null,
        location: p.location ?? null,
        details: {
          projectTitle: p.projectTitle,
          projectDescription: p.projectDescription,
          ...(p.expectedDate ? { expectedDate: p.expectedDate } : {}),
          ...(p.location ? { location: p.location } : {}),
          ...(p.estimatedBudget ? { estimatedBudget: p.estimatedBudget } : {}),
          ...(p.additionalRequirements ? { additionalRequirements: p.additionalRequirements } : {}),
        },
      };
    }
  }
}

async function resolveServiceBySlug(slug: string): Promise<{ slug: string; title: string } | null> {
  if (isDatabaseReady()) {
    const rows = await dbQuery<ServiceLookupRow[]>(
      'SELECT slug, title FROM services WHERE slug = ? LIMIT 1',
      [slug]
    );
    return rows[0] ? { slug: rows[0].slug, title: rows[0].title } : null;
  }
  const found = previewStore.services.find((s) => s.slug === slug);
  return found ? { slug: found.slug, title: found.title } : null;
}

function buildReferenceCode(): string {
  const dateStamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ISOKO-INQ-${dateStamp}-${rand}`;
}

function formatDetailsText(details: Record<string, unknown>): string {
  return Object.entries(details)
    .map(([k, v]) => {
      const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
      const valueStr = Array.isArray(v) ? v.join(', ') : String(v);
      return `- ${label}: ${valueStr}`;
    })
    .join('\n');
}

async function hydrateInquiriesFromDb(rows: InquiryRow[]): Promise<ServiceInquiryRecord[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const [attRows, histRows] = await Promise.all([
    dbQuery<AttachmentRow[]>(
      `SELECT * FROM service_inquiry_attachments WHERE inquiry_id IN (${placeholders}) ORDER BY created_at ASC`,
      ids
    ),
    dbQuery<HistoryRow[]>(
      `SELECT * FROM service_inquiry_history WHERE inquiry_id IN (${placeholders}) ORDER BY created_at DESC`,
      ids
    ),
  ]);

  const attMap = new Map<string, ServiceInquiryAttachmentRecord[]>();
  for (const a of attRows) {
    const list = attMap.get(a.inquiry_id) ?? [];
    list.push(mapAttachment(a));
    attMap.set(a.inquiry_id, list);
  }

  const histMap = new Map<string, ServiceInquiryHistoryRecord[]>();
  for (const h of histRows) {
    const list = histMap.get(h.inquiry_id) ?? [];
    list.push(mapHistory(h));
    histMap.set(h.inquiry_id, list);
  }

  return rows.map((r) => mapInquiry(r, attMap.get(r.id) ?? [], histMap.get(r.id) ?? []));
}

const router = Router();

// --- Public Submission Route (HIRE ISOKO TV) ---
router.post(
  '/',
  publicFormRateLimiter,
  optionalAuth,
  handleMultipart(inquiryAttachmentUpload.array('attachments', 3)),
  async (req, res, next) => {
    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    try {
      // Honeypot check (never collides with visible fields)
      const hpValue =
        typeof req.body?.hpWebsite === 'string'
          ? req.body.hpWebsite
          : typeof req.body?.honeypot === 'string'
            ? req.body.honeypot
            : '';
      if (hpValue.trim().length > 0) {
        await cleanupUploadedFiles(uploadedFiles);
        res.status(200).json({ ok: true, data: { ignored: true } });
        return;
      }

      // Merge JSON string `details` (from multipart) or nested `details` object with top-level body fields
      const rawBody = (req.body || {}) as Record<string, unknown>;
      const nestedDetails = parseJsonObject(rawBody.details);
      const mergedInput: Record<string, unknown> = {
        ...nestedDetails,
        ...rawBody,
      };
      delete mergedInput.details;

      const normalized = validateAndNormalizePayload(mergedInput);
      const service = await resolveServiceBySlug(normalized.serviceSlug);
      if (!service) {
        throw new NotFoundError(`Service "${normalized.serviceSlug}" was not found`);
      }

      // Digital media inquiry form does not allow unsolicited file attachments
      if (normalized.serviceSlug === 'digital-media-communication' && uploadedFiles.length > 0) {
        throw new BadRequestError('Attachments are not accepted for digital media communication inquiries');
      }

      const submissionFingerprint = sha256(
        `${service.slug}|${normalized.email.toLowerCase()}|${normalized.projectTitle.toLowerCase()}|${normalized.summary.slice(0, 120).toLowerCase()}`
      );

      // Duplicate submission guard (5-minute window)
      if (isDatabaseReady()) {
        const dupRows = await dbQuery<RowDataPacket[]>(
          `SELECT id FROM service_inquiries
           WHERE submission_fingerprint = ? AND created_at >= (NOW() - INTERVAL 5 MINUTE)
           LIMIT 1`,
          [submissionFingerprint]
        );
        if (dupRows.length > 0) {
          throw new ConflictError(
            'A matching service inquiry was recently received. Please wait a few minutes before submitting again.'
          );
        }
      } else {
        const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
        const dup = previewStore.serviceInquiries.find(
          (i) =>
            i.submissionFingerprint === submissionFingerprint &&
            new Date(i.createdAt).getTime() >= fiveMinutesAgo
        );
        if (dup) {
          throw new ConflictError(
            'A matching service inquiry was recently received. Please wait a few minutes before submitting again.'
          );
        }
      }

      const id = generateId('inq');
      const historyId = generateId('ihis');
      const referenceCode = buildReferenceCode();
      const nowIso = new Date().toISOString();

      const attachmentRecords: ServiceInquiryAttachmentRecord[] = uploadedFiles.map((f) => ({
        id: generateId('iatt'),
        inquiryId: id,
        originalName: path.basename(f.originalname || 'attachment'),
        storedName: path.basename(f.filename),
        mimeType: f.mimetype,
        sizeBytes: f.size,
        createdAt: nowIso,
      }));

      const initialHistory: ServiceInquiryHistoryRecord = {
        id: historyId,
        inquiryId: id,
        action: 'INQUIRY_SUBMITTED',
        previousStatus: null,
        newStatus: 'NEW',
        note: `Submitted via HIRE ISOKO TV (${service.title})`,
        actorUserId: req.authUser?.id ?? null,
        actorEmail: req.authUser?.email ?? normalized.email,
        createdAt: nowIso,
      };

      // Email notifications (graceful if SMTP or recipient is unconfigured or fails)
      const adminRecipient =
        env.smtp.contactRecipient ||
        env.smtp.user ||
        (previewStore.siteSettings.contact_email || '').trim();
      const emailDeliveryStatus = adminRecipient
        ? await sendMailIfConfigured({
            to: adminRecipient,
            replyTo: normalized.email,
            subject: `[HIRE ISOKO TV · ${referenceCode}] ${service.title} — ${normalized.projectTitle}`,
            text: [
              `Reference: ${referenceCode}`,
              `Service: ${service.title} (${service.slug})`,
              `Client: ${normalized.fullName}`,
              `Organisation: ${normalized.organization || 'Individual / Not specified'}`,
              `Email: ${normalized.email}`,
              `Phone: ${normalized.phone}`,
              `Submitted: ${nowIso}`,
              `Attachments: ${attachmentRecords.length}`,
              '',
              'Project Details:',
              formatDetailsText(normalized.details),
            ].join('\n'),
          })
        : 'not_configured';

      const customerEmailStatus = await sendMailIfConfigured({
        to: normalized.email,
        subject: `ISOKO TV RWANDA — Inquiry Received (${referenceCode})`,
        text: [
          `Hello ${normalized.fullName},`,
          '',
          `Thank you for contacting ISOKO TV RWANDA LTD regarding ${service.title}.`,
          `Your inquiry reference number is: ${referenceCode}`,
          `Project: ${normalized.projectTitle}`,
          '',
          'Our production team will review your brief and respond shortly.',
          '',
          'Stories. Creativity. Impact.',
          'ISOKO TV RWANDA LTD · Kigali, Rwanda',
        ].join('\n'),
      });

      if (isDatabaseReady()) {
        await withTransaction(async (conn) => {
          await conn.execute(
            `INSERT INTO service_inquiries
              (id, reference_code, service_slug, service_title, full_name, organization, email, phone, project_title, summary, details_json, estimated_budget, expected_date, location, status, email_delivery_status, customer_email_status, submission_fingerprint)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?, ?)`,
            [
              id,
              referenceCode,
              service.slug,
              service.title,
              normalized.fullName,
              normalized.organization,
              normalized.email,
              normalized.phone,
              normalized.projectTitle,
              normalized.summary,
              JSON.stringify(normalized.details),
              normalized.estimatedBudget,
              normalized.expectedDate,
              normalized.location,
              emailDeliveryStatus,
              customerEmailStatus,
              submissionFingerprint,
            ]
          );

          for (const att of attachmentRecords) {
            await conn.execute(
              `INSERT INTO service_inquiry_attachments (id, inquiry_id, original_name, stored_name, mime_type, size_bytes)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [att.id, id, att.originalName, att.storedName, att.mimeType, att.sizeBytes]
            );
          }

          await conn.execute(
            `INSERT INTO service_inquiry_history (id, inquiry_id, action, previous_status, new_status, note, actor_user_id, actor_email)
             VALUES (?, ?, ?, NULL, 'NEW', ?, ?, ?)`,
            [
              initialHistory.id,
              id,
              initialHistory.action,
              initialHistory.note ?? null,
              initialHistory.actorUserId ?? null,
              initialHistory.actorEmail ?? null,
            ]
          );
        });
      } else {
        previewStore.serviceInquiries.unshift({
          id,
          referenceCode,
          serviceSlug: service.slug,
          serviceTitle: service.title,
          fullName: normalized.fullName,
          organization: normalized.organization,
          email: normalized.email,
          phone: normalized.phone,
          projectTitle: normalized.projectTitle,
          summary: normalized.summary,
          details: normalized.details,
          estimatedBudget: normalized.estimatedBudget,
          expectedDate: normalized.expectedDate,
          location: normalized.location,
          status: 'NEW',
          internalNotes: null,
          emailDeliveryStatus,
          customerEmailStatus,
          submissionFingerprint,
          attachments: attachmentRecords,
          history: [initialHistory],
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      res.status(201).json({
        ok: true,
        data: {
          id,
          referenceCode,
          serviceSlug: service.slug,
          serviceTitle: service.title,
          projectTitle: normalized.projectTitle,
          status: 'NEW',
          emailDeliveryStatus,
          customerEmailStatus,
          attachmentCount: attachmentRecords.length,
          createdAt: nowIso,
        },
      });
    } catch (err) {
      await cleanupUploadedFiles(uploadedFiles);
      next(err);
    }
  }
);

// --- Protected Private Attachment Download (Defined BEFORE /:id) ---
router.get(
  '/files/:storedName',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  (req, res, next) => {
    try {
      const confined = resolveConfinedUploadPath(PRIVATE_INQUIRY_DIR, req.params.storedName);
      if (!confined || !fs.existsSync(confined)) {
        throw new NotFoundError('Attachment file not found');
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.download(confined, path.basename(confined));
    } catch (err) {
      next(err);
    }
  }
);

// --- Protected Admin / Staff Listing, Filtering & Search ---
router.get(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  async (req, res, next) => {
    try {
      const serviceSlug = typeof req.query.serviceSlug === 'string' ? req.query.serviceSlug.trim() : '';
      const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let items: ServiceInquiryRecord[];
      if (isDatabaseReady()) {
        const conditions: string[] = [];
        const params: unknown[] = [];

        if (serviceSlug && serviceSlug !== 'all') {
          conditions.push('service_slug = ?');
          params.push(serviceSlug);
        }
        if (status && status !== 'ALL') {
          conditions.push('status = ?');
          params.push(status);
        }
        if (q) {
          conditions.push(
            '(LOWER(full_name) LIKE ? OR LOWER(COALESCE(organization, "")) LIKE ? OR LOWER(email) LIKE ? OR LOWER(reference_code) LIKE ? OR LOWER(project_title) LIKE ?)'
          );
          const like = `%${q}%`;
          params.push(like, like, like, like, like);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const rows = await dbQuery<InquiryRow[]>(
          `SELECT * FROM service_inquiries ${whereClause} ORDER BY created_at DESC LIMIT 300`,
          params
        );
        items = await hydrateInquiriesFromDb(rows);
      } else {
        items = [...previewStore.serviceInquiries];
        if (serviceSlug && serviceSlug !== 'all') {
          items = items.filter((i) => i.serviceSlug === serviceSlug);
        }
        if (status && status !== 'ALL') {
          items = items.filter((i) => i.status === status);
        }
        if (q) {
          items = items.filter(
            (i) =>
              i.fullName.toLowerCase().includes(q) ||
              (i.organization || '').toLowerCase().includes(q) ||
              i.email.toLowerCase().includes(q) ||
              i.referenceCode.toLowerCase().includes(q) ||
              i.projectTitle.toLowerCase().includes(q)
          );
        }
      }

      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// --- Protected Single Inquiry Detail ---
router.get(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      let item: ServiceInquiryRecord | undefined;
      if (isDatabaseReady()) {
        const rows = await dbQuery<InquiryRow[]>(
          'SELECT * FROM service_inquiries WHERE id = ? OR reference_code = ? LIMIT 1',
          [id, id]
        );
        const hydrated = await hydrateInquiriesFromDb(rows);
        item = hydrated[0];
      } else {
        item = previewStore.serviceInquiries.find(
          (i) => i.id === id || i.referenceCode === id
        );
      }

      if (!item) {
        throw new NotFoundError('Service inquiry not found');
      }

      res.json({ ok: true, data: item });
    } catch (err) {
      next(err);
    }
  }
);

// --- Protected Status & Internal Notes Update with History Log ---
router.patch(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'),
  validate({
    body: z
      .object({
        status: z.enum(INQUIRY_STATUSES).optional(),
        internalNotes: z.string().trim().max(4000).nullable().optional(),
        historyNote: z.string().trim().max(500).optional(),
      })
      .refine((b) => b.status !== undefined || b.internalNotes !== undefined, {
        message: 'Provide status or internalNotes to update',
      }),
  }),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const body = req.body as {
        status?: ServiceInquiryStatus;
        internalNotes?: string | null;
        historyNote?: string;
      };

      const nowIso = new Date().toISOString();
      const historyId = generateId('ihis');
      let updated: ServiceInquiryRecord | undefined;

      if (isDatabaseReady()) {
        const existingRows = await dbQuery<InquiryRow[]>(
          'SELECT * FROM service_inquiries WHERE id = ? LIMIT 1',
          [id]
        );
        const cur = existingRows[0];
        if (!cur) throw new NotFoundError('Service inquiry not found');

        const nextStatus = body.status ?? cur.status;
        const nextNotes =
          body.internalNotes !== undefined ? body.internalNotes : cur.internal_notes;
        const action =
          body.status && body.status !== cur.status ? 'STATUS_UPDATED' : 'NOTES_UPDATED';
        const noteText =
          body.historyNote ||
          (action === 'STATUS_UPDATED'
            ? `Status changed from ${cur.status} to ${nextStatus}`
            : 'Internal notes updated');

        await withTransaction(async (conn) => {
          await conn.execute(
            'UPDATE service_inquiries SET status = ?, internal_notes = ? WHERE id = ?',
            [nextStatus, nextNotes, id]
          );
          await conn.execute(
            `INSERT INTO service_inquiry_history (id, inquiry_id, action, previous_status, new_status, note, actor_user_id, actor_email)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              historyId,
              id,
              action,
              cur.status,
              nextStatus,
              noteText,
              req.authUser!.id,
              req.authUser!.email,
            ]
          );
        });

        const refreshedRows = await dbQuery<InquiryRow[]>(
          'SELECT * FROM service_inquiries WHERE id = ? LIMIT 1',
          [id]
        );
        updated = (await hydrateInquiriesFromDb(refreshedRows))[0];
      } else {
        const cur = previewStore.serviceInquiries.find((i) => i.id === id);
        if (!cur) throw new NotFoundError('Service inquiry not found');

        const prevStatus = cur.status;
        const nextStatus = body.status ?? cur.status;
        const action =
          body.status && body.status !== prevStatus ? 'STATUS_UPDATED' : 'NOTES_UPDATED';
        const noteText =
          body.historyNote ||
          (action === 'STATUS_UPDATED'
            ? `Status changed from ${prevStatus} to ${nextStatus}`
            : 'Internal notes updated');

        cur.status = nextStatus;
        if (body.internalNotes !== undefined) {
          cur.internalNotes = body.internalNotes;
        }
        cur.updatedAt = nowIso;
        cur.history.unshift({
          id: historyId,
          inquiryId: id,
          action,
          previousStatus: prevStatus,
          newStatus: nextStatus,
          note: noteText,
          actorUserId: req.authUser!.id,
          actorEmail: req.authUser!.email,
          createdAt: nowIso,
        });
        updated = cur;
      }

      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'SERVICE_INQUIRY_UPDATE',
        resourceType: 'service_inquiry',
        resourceId: id,
        metadata: { status: body.status, hasNotes: body.internalNotes !== undefined },
        ipAddress: req.ip,
      });

      res.json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export const serviceInquiriesRoutes = router;
