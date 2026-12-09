import { Router } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { requireAdminKey } from '../../middleware/admin-key.js';
import { processDocument } from '../../rag/rag.service.js';
import { fail, ok } from '../../utils/http.js';
import { academicCatalog, getCatalogSubject, getContentCategory } from './academic-catalog.js';
import { normalizeAdminMetadata, validateAdminContent } from './content-validation.js';

const router = Router();
const activeProcessing = new Set();
const contentRequestSchema = z.object({
  metadata: z.unknown(),
  content: z.record(z.string(), z.unknown()),
  originalFilename: z.string().trim().max(255).optional()
});

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
  }
  return value;
}

function contentHash(content) {
  return crypto.createHash('sha256').update(JSON.stringify(canonicalize(content))).digest('hex');
}

function metadataErrors(metadata) {
  const parsed = normalizeAdminMetadata(metadata);
  if (!parsed.success) {
    return { data: null, errors: parsed.error.issues.map(issue => ({ path: issue.path.join('.') || 'metadata', message: issue.message })) };
  }
  const value = parsed.data;
  const errors = [];
  const selection = getCatalogSubject(value.program, value.academicLevel, value.subjectCode);
  if (!selection) errors.push({ path: 'metadata.subjectCode', message: 'Select a subject from the selected program and academic level' });
  if (!getContentCategory(value.contentCategory)) errors.push({ path: 'metadata.contentCategory', message: 'Select a supported content category' });
  return { data: value, errors, selection };
}

function getExamMetadata(content, category) {
  const metadata = content.metadata && typeof content.metadata === 'object' ? content.metadata : {};
  const totalMarks = content.total_marks ?? content.totalMarks ?? metadata.marks ?? metadata.totalMarks;
  const durationMinutes = content.duration_minutes ?? content.durationMinutes ?? metadata.duration_minutes ?? metadata.durationMinutes;
  return {
    totalMarks: Number.isFinite(Number(totalMarks)) && Number(totalMarks) > 0 ? Number(totalMarks) : null,
    durationMinutes: Number.isInteger(Number(durationMinutes)) && Number(durationMinutes) > 0 ? Number(durationMinutes) : null,
    examDate: content.examDate || content.date ? new Date(content.examDate || content.date) : null,
    examType: category.label
  };
}

function historySelect() {
  return {
    id: true,
    title: true,
    fileName: true,
    courseCode: true,
    courseName: true,
    weekNumber: true,
    documentType: true,
    examType: true,
    examDate: true,
    totalMarks: true,
    durationMinutes: true,
    program: true,
    academicLevel: true,
    contentCategory: true,
    sourceFormat: true,
    originalFilename: true,
    uploadedBy: true,
    contentRecordCount: true,
    status: true,
    errorMessage: true,
    chunkCount: true,
    createdAt: true,
    processingStartedAt: true,
    processedAt: true
  };
}

function startProcessing(documentId) {
  if (activeProcessing.has(documentId)) return;
  activeProcessing.add(documentId);
  setImmediate(() => {
    processDocument(documentId)
      .catch(error => console.error(`Admin JSON processing failed for ${documentId}: ${error.message}`))
      .finally(() => activeProcessing.delete(documentId));
  });
}

async function processInlineForVercel(documentId, res, successMessage) {
  try {
    const processing = await processDocument(documentId);
    const document = await prisma.studyDocument.findUnique({
      where: { id: documentId },
      select: historySelect()
    });
    return ok(res, { ...document, processing }, successMessage);
  } catch (error) {
    const document = await prisma.studyDocument.findUnique({
      where: { id: documentId },
      select: historySelect()
    }).catch(() => null);
    return fail(res, 422, 'PROCESSING_FAILED', 'The JSON was saved but processing failed', {
      message: String(error.message || 'Processing failed').slice(0, 1000),
      document
    });
  }
}

router.use(requireAdminKey);

router.get('/catalog', (_req, res) => ok(res, academicCatalog));

router.post('/content/validate', (req, res) => {
  const request = contentRequestSchema.safeParse(req.body);
  if (!request.success) return fail(res, 400, 'INVALID_REQUEST', 'Provide metadata and a JSON object in content', request.error.issues);
  const metadata = metadataErrors(request.data.metadata);
  if (metadata.errors.length) return fail(res, 400, 'INVALID_METADATA', 'Academic selections are invalid', metadata.errors);
  const validation = validateAdminContent(metadata.data.contentCategory, request.data.content);
  if (!validation.valid) return fail(res, 400, 'INVALID_CONTENT', 'JSON content does not match the selected category', validation.errors);
  const category = getContentCategory(metadata.data.contentCategory);
  if (category.code === 'NOTES' && !(metadata.data.weekNumber ?? request.data.content.weekNumber ?? request.data.content.metadata?.weekNumber)) {
    return fail(res, 400, 'WEEK_REQUIRED', 'Notes content requires a positive week number');
  }
  return ok(res, {
    valid: true,
    category: category.label,
    recordCount: validation.recordCount,
    warnings: validation.warnings,
    subject: metadata.selection.subject
  }, 'JSON validated');
});

router.post('/content', async (req, res, next) => {
  const request = contentRequestSchema.safeParse(req.body);
  if (!request.success) return fail(res, 400, 'INVALID_REQUEST', 'Provide metadata and a JSON object in content', request.error.issues);
  const metadata = metadataErrors(request.data.metadata);
  if (metadata.errors.length) return fail(res, 400, 'INVALID_METADATA', 'Academic selections are invalid', metadata.errors);
  const { content } = request.data;
  const validation = validateAdminContent(metadata.data.contentCategory, content);
  if (!validation.valid) return fail(res, 400, 'INVALID_CONTENT', 'JSON content does not match the selected category', validation.errors);
  const category = getContentCategory(metadata.data.contentCategory);
  const notesWeek = metadata.data.weekNumber ?? content.weekNumber ?? content.metadata?.weekNumber;
  if (category.code === 'NOTES' && (!Number.isInteger(Number(notesWeek)) || Number(notesWeek) < 1)) {
    return fail(res, 400, 'WEEK_REQUIRED', 'Notes content requires a positive week number');
  }

  const hash = contentHash(content);
  const existing = await prisma.studyDocument.findFirst({
    where: {
      courseCode: metadata.selection.subject.code,
      contentCategory: category.code,
      sourceHash: hash
    },
    select: historySelect()
  });
  if (existing) return fail(res, 409, 'DUPLICATE_CONTENT', 'This exact JSON content was already uploaded', { document: existing });

  try {
    const exam = getExamMetadata(content, category);
    const originalFilename = request.data.originalFilename ? path.basename(request.data.originalFilename) : null;
    const filenameStem = originalFilename ? path.basename(originalFilename, path.extname(originalFilename)) : `${metadata.selection.subject.code}-${category.code}`;
    const fileName = `${filenameStem.slice(0, 180)}-${hash.slice(0, 12)}.json`;
    const title = typeof content.title === 'string' && content.title.trim()
      ? content.title.trim().slice(0, 200)
      : `${metadata.selection.subject.code} ${category.label}`;
    const document = await prisma.studyDocument.create({
      data: {
        title,
        fileName,
        mimeType: 'application/json',
        localPath: `json://${hash}`,
        courseCode: metadata.selection.subject.code,
        courseName: metadata.selection.subject.name,
        weekNumber: category.code === 'NOTES' ? Number(notesWeek) : null,
        documentType: category.documentType,
        examType: category.code === 'NOTES' ? null : exam.examType,
        examDate: Number.isNaN(exam.examDate?.getTime()) ? null : exam.examDate,
        totalMarks: exam.totalMarks,
        durationMinutes: exam.durationMinutes,
        program: metadata.selection.program.code,
        academicLevel: metadata.selection.level.code,
        contentCategory: category.code,
        sourceFormat: 'JSON',
        sourceHash: hash,
        originalFilename,
        uploadedBy: req.adminPrincipal,
        contentRecordCount: validation.recordCount,
        originalContent: content,
        status: 'PENDING'
      },
      select: historySelect()
    });
    if (process.env.VERCEL) {
      return processInlineForVercel(document.id, res, 'JSON uploaded and processed');
    }
    startProcessing(document.id);
    return ok(res, { ...document, validationWarnings: validation.warnings }, 'JSON accepted; processing started', 202);
  } catch (error) {
    if (error.code === 'P2002') {
      const duplicate = await prisma.studyDocument.findFirst({
        where: { courseCode: metadata.selection.subject.code, contentCategory: category.code, sourceHash: hash },
        select: historySelect()
      });
      if (duplicate) return fail(res, 409, 'DUPLICATE_CONTENT', 'This exact JSON content was already uploaded', { document: duplicate });
    }
    return next(error);
  }
});

router.get('/content', async (req, res, next) => {
  const status = req.query.status ? String(req.query.status).toUpperCase() : undefined;
  if (status && !['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'].includes(status)) {
    return fail(res, 400, 'INVALID_STATUS', 'Unsupported processing status');
  }
  try {
    const documents = await prisma.studyDocument.findMany({
      where: {
        sourceFormat: 'JSON',
        program: 'DS',
        ...(status ? { status } : {})
      },
      select: historySelect(),
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    return ok(res, documents);
  } catch (error) { return next(error); }
});

router.get('/content/:id', async (req, res, next) => {
  try {
    const document = await prisma.studyDocument.findFirst({
      where: { id: req.params.id, sourceFormat: 'JSON' },
      select: { ...historySelect(), contentJson: true, originalContent: true }
    });
    if (!document) return fail(res, 404, 'ADMIN_CONTENT_NOT_FOUND', 'JSON upload not found');
    return ok(res, document);
  } catch (error) { return next(error); }
});

router.post('/content/:id/process', async (req, res, next) => {
  try {
    const document = await prisma.studyDocument.findFirst({
      where: { id: req.params.id, sourceFormat: 'JSON' },
      select: historySelect()
    });
    if (!document) return fail(res, 404, 'ADMIN_CONTENT_NOT_FOUND', 'JSON upload not found');
    if (activeProcessing.has(document.id)) {
      return fail(res, 409, 'PROCESSING_ALREADY_ACTIVE', 'This upload is already queued or processing');
    }
    if (document.status === 'COMPLETED') {
      return fail(res, 409, 'CONTENT_ALREADY_PROCESSED', 'This upload is already complete');
    }
    await prisma.studyDocument.update({ where: { id: document.id }, data: { status: 'PENDING', errorMessage: null } });
    if (process.env.VERCEL) {
      return processInlineForVercel(document.id, res, 'Retry processed');
    }
    startProcessing(document.id);
    return ok(res, { ...document, status: 'PENDING' }, 'Retry processing started', 202);
  } catch (error) { return next(error); }
});

export default router;