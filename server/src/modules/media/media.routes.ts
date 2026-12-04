import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady } from '../../config/database.ts';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { BadRequestError, NotFoundError } from '../../middleware/errorHandler.ts';
import {
  handleMultipart,
  PUBLIC_MEDIA_DIR,
  publicImageUpload,
  resolveConfinedUploadPath,
} from '../../middleware/upload.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { MediaAssetRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface MediaRow extends RowDataPacket {
  id: string;
  title: string;
  original_name: string;
  stored_name: string;
  mime_type: string;
  size_bytes: number;
  category: string;
  url_path: string;
  alt_text: string | null;
  uploaded_by: string | null;
  created_at: Date | string;
}

function mapMedia(r: MediaRow): MediaAssetRecord {
  return {
    id: r.id,
    title: r.title,
    originalName: r.original_name,
    storedName: r.stored_name,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes),
    category: r.category,
    urlPath: r.url_path,
    altText: r.alt_text,
    uploadedBy: r.uploaded_by,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

const router = Router();

// Public safe image serving from confined directory
router.get('/files/:storedName', (req, res, next) => {
  try {
    const confined = resolveConfinedUploadPath(PUBLIC_MEDIA_DIR, req.params.storedName);
    if (!confined || !fs.existsSync(confined)) {
      throw new NotFoundError('Media asset not found');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(confined);
  } catch (err) {
    next(err);
  }
});

// Staff Media Library list
router.get(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'MODERATOR'),
  async (_req, res, next) => {
    try {
      let items: MediaAssetRecord[];
      if (isDatabaseReady()) {
        const rows = await dbQuery<MediaRow[]>(
          'SELECT * FROM media_assets ORDER BY created_at DESC LIMIT 200'
        );
        items = rows.map(mapMedia);
      } else {
        items = [...previewStore.mediaAssets];
      }
      res.json({ ok: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// Staff Image Upload
router.post(
  '/upload',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'EDITOR'),
  handleMultipart(publicImageUpload.single('file')),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new BadRequestError('Please attach an image file (JPEG, PNG, or WEBP, max 5 MB)');
      }
      const id = generateId('media');
      const storedName = path.basename(req.file.filename);
      const urlPath = `/api/media/files/${encodeURIComponent(storedName)}`;
      const title =
        typeof req.body?.title === 'string' && req.body.title.trim()
          ? req.body.title.trim().slice(0, 255)
          : req.file.originalname.slice(0, 255);
      const category =
        typeof req.body?.category === 'string' && req.body.category.trim()
          ? req.body.category.trim().slice(0, 80)
          : 'general';
      const altText =
        typeof req.body?.altText === 'string' && req.body.altText.trim()
          ? req.body.altText.trim().slice(0, 255)
          : title;

      let created: MediaAssetRecord;
      if (isDatabaseReady()) {
        await dbExecute(
          `INSERT INTO media_assets (id, title, original_name, stored_name, mime_type, size_bytes, category, url_path, alt_text, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            title,
            req.file.originalname,
            storedName,
            req.file.mimetype,
            req.file.size,
            category,
            urlPath,
            altText,
            req.authUser!.id,
          ]
        );
        const rows = await dbQuery<MediaRow[]>('SELECT * FROM media_assets WHERE id = ? LIMIT 1', [id]);
        created = mapMedia(rows[0]);
      } else {
        created = {
          id,
          title,
          originalName: req.file.originalname,
          storedName,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          category,
          urlPath,
          altText,
          uploadedBy: req.authUser!.id,
          createdAt: new Date().toISOString(),
        };
        previewStore.mediaAssets.unshift(created);
      }

      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'MEDIA_UPLOAD',
        resourceType: 'media_asset',
        resourceId: id,
        metadata: { storedName, sizeBytes: req.file.size },
        ipAddress: req.ip,
      });

      res.status(201).json({ ok: true, data: created });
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
      let storedName: string | null = null;

      if (isDatabaseReady()) {
        const rows = await dbQuery<MediaRow[]>('SELECT * FROM media_assets WHERE id = ? LIMIT 1', [id]);
        if (!rows[0]) throw new NotFoundError('Media asset not found');
        storedName = rows[0].stored_name;
        await dbExecute('DELETE FROM media_assets WHERE id = ?', [id]);
      } else {
        const idx = previewStore.mediaAssets.findIndex((m) => m.id === id);
        if (idx === -1) throw new NotFoundError('Media asset not found');
        storedName = previewStore.mediaAssets[idx].storedName;
        previewStore.mediaAssets.splice(idx, 1);
      }

      if (storedName) {
        const confined = resolveConfinedUploadPath(PUBLIC_MEDIA_DIR, storedName);
        if (confined && fs.existsSync(confined)) {
          try {
            fs.unlinkSync(confined);
          } catch {
            // Ignore unlink failure
          }
        }
      }

      await recordAuditLog({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        action: 'MEDIA_DELETE',
        resourceType: 'media_asset',
        resourceId: id,
        ipAddress: req.ip,
      });
      res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export const mediaRoutes = router;
