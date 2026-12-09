import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { prisma } from '../../config/database.js';
import { ok, fail } from '../../utils/http.js';
import { requireIngestionKey } from '../../middleware/ingestion-key.js';
import { processDocument } from '../../rag/rag.service.js';
import { uploadMetadataSchema } from './document-metadata.js';

const router = Router();
await fs.mkdir(env.UPLOAD_DIR, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf' || path.extname(file.originalname).toLowerCase() !== '.pdf') {
      return cb(Object.assign(new Error('Only PDF files are accepted'), { status: 400 }));
    }
    cb(null, true);
  }
});

router.post('/upload', requireIngestionKey, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return fail(res, 400, 'FILE_REQUIRED', 'Attach a PDF using multipart field "file"');
    }

    const parsedMetadata = uploadMetadataSchema.safeParse(req.body);
    if (!parsedMetadata.success) {
      await fs.unlink(req.file.path).catch(() => {});
      return fail(res, 400, 'INVALID_METADATA', 'Invalid document metadata', parsedMetadata.error.issues);
    }
    const metadata = parsedMetadata.data;

    const doc = await prisma.studyDocument.create({
      data: {
        title: metadata.title || req.file.originalname,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        localPath: req.file.path,
        courseCode: metadata.courseCode,
        courseName: metadata.courseName,
        weekNumber: metadata.weekNumber ?? null,
        documentType: metadata.documentType,
        examType: metadata.examType ?? null,
        examDate: metadata.examDate ?? null,
        totalMarks: metadata.totalMarks ?? null,
        durationMinutes: metadata.durationMinutes ?? null,
        status: 'PENDING'
      }
    });

    return ok(res, { document: doc }, 'PDF uploaded; ready for processing', 201);
  } catch (e) {
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {});
    next(e);
  }
});

router.post('/:id/process', requireIngestionKey, async (req, res, next) => {
  try { return ok(res, await processDocument(req.params.id), 'Document processed and indexed'); }
  catch (e) { next(e); }
});
router.get('/', async (_req, res, next) => {
  try { return ok(res, await prisma.studyDocument.findMany({ orderBy: { createdAt: 'desc' } })); }
  catch (e) { next(e); }
});
router.get('/:id', async (req, res, next) => {
  try {
    const doc = await prisma.studyDocument.findUnique({ where: { id: req.params.id } });
    if (!doc) return fail(res, 404, 'DOCUMENT_NOT_FOUND', 'Document not found');
    return ok(res, doc);
  } catch (e) { next(e); }
});
router.get('/:id/content', async (req, res, next) => {
  try {
    const doc = await prisma.studyDocument.findUnique({ where: { id: req.params.id }, select: { id: true, title: true, courseCode: true, weekNumber: true, contentJson: true, status: true } });
    if (!doc) return fail(res, 404, 'DOCUMENT_NOT_FOUND', 'Document not found');
    return ok(res, doc);
  } catch (e) { next(e); }
});
router.delete('/:id', requireIngestionKey, async (req, res, next) => {
  try {
    const doc = await prisma.studyDocument.findUnique({ where: { id: req.params.id } });
    if (!doc) return fail(res, 404, 'DOCUMENT_NOT_FOUND', 'Document not found');
    await prisma.studyDocument.delete({ where: { id: doc.id } });
    await fs.unlink(doc.localPath).catch(() => {});
    return ok(res, { id: doc.id }, 'Document and indexed chunks deleted');
  } catch (e) { next(e); }
});
export default router;
