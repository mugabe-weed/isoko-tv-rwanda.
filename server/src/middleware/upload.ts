import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import multer, { MulterError } from 'multer';
import { fileURLToPath } from 'node:url';
import { BadRequestError } from './errorHandler.ts';
import { generateId } from '../utils/crypto.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.resolve(__dirname, '../../../uploads');
export const PUBLIC_MEDIA_DIR = path.join(UPLOADS_ROOT, 'public-media');
export const PRIVATE_CASTING_DIR = path.join(UPLOADS_ROOT, 'private-casting');
export const PRIVATE_INQUIRY_DIR = path.join(UPLOADS_ROOT, 'private-inquiries');

fs.mkdirSync(PUBLIC_MEDIA_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_CASTING_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_INQUIRY_DIR, { recursive: true });

const IMAGE_MIME_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const CASTING_MIME_MAP: Record<string, string> = {
  ...IMAGE_MIME_MAP,
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const INQUIRY_MIME_MAP: Record<string, string> = {
  ...CASTING_MIME_MAP,
  'text/plain': '.txt',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_INQUIRY_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function makeDiskStorage(targetDir: string, allowedMimeMap: Record<string, string>) {
  return multer.diskStorage({
    destination(_req, _file, cb) {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename(_req, file, cb) {
      const ext = allowedMimeMap[file.mimetype];
      if (!ext) {
        cb(new BadRequestError(`Unsupported file type: ${file.mimetype}`), '');
        return;
      }
      cb(null, `${generateId('asset')}${ext}`);
    },
  });
}

function makeFileFilter(allowedMimeMap: Record<string, string>, allowedExts: Set<string>) {
  return (
    _req: Request,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback
  ): void => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!allowedMimeMap[file.mimetype] || !allowedExts.has(ext)) {
      cb(new BadRequestError(`Unsupported file format (${file.mimetype || ext})`));
      return;
    }
    cb(null, true);
  };
}

export const publicImageUpload = multer({
  storage: makeDiskStorage(PUBLIC_MEDIA_DIR, IMAGE_MIME_MAP),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: makeFileFilter(IMAGE_MIME_MAP, new Set(['.jpg', '.jpeg', '.png', '.webp'])),
});

export const castingDocumentUpload = multer({
  storage: makeDiskStorage(PRIVATE_CASTING_DIR, CASTING_MIME_MAP),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 2 },
  fileFilter: makeFileFilter(
    CASTING_MIME_MAP,
    new Set(['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp'])
  ),
});

export const inquiryAttachmentUpload = multer({
  storage: makeDiskStorage(PRIVATE_INQUIRY_DIR, INQUIRY_MIME_MAP),
  limits: { fileSize: MAX_INQUIRY_UPLOAD_BYTES, files: 3 },
  fileFilter: makeFileFilter(
    INQUIRY_MIME_MAP,
    new Set(['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp', '.txt', '.ppt', '.pptx'])
  ),
});

export function handleMultipart(
  middleware: (req: Request, res: Response, cb: (err?: unknown) => void) => void
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      next();
      return;
    }
    middleware(req, res, (err?: unknown) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          next(new BadRequestError('Uploaded file exceeds the maximum allowed size'));
          return;
        }
        next(new BadRequestError(err.message));
        return;
      }
      next(err);
    });
  };
}

export function resolveConfinedUploadPath(baseDir: string, rawFilename: string): string | null {
  const cleanName = path.basename(rawFilename);
  if (!cleanName || cleanName !== rawFilename || cleanName.includes('..')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, cleanName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}
