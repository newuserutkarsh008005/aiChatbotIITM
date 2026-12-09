import { Router } from 'express';
import { z } from 'zod';
import { ok, fail } from '../../utils/http.js';
import { searchKnowledge } from '../../rag/retrieval/vector-search.js';
import { prisma } from '../../config/database.js';

const router = Router();
const searchSchema = z.object({
  query: z.string().min(3).max(4000),
  courseCode: z.string().optional(),
  weekNumber: z.number().int().positive().optional(),
  topK: z.number().int().min(1).max(20).optional()
});
router.post('/search', async (req, res, next) => {
  const parsed = searchSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid search request', parsed.error.issues);
  try { return ok(res, await searchKnowledge(parsed.data), 'Relevant knowledge retrieved'); }
  catch (e) { next(e); }
});
router.get('/courses', async (_req, res, next) => {
  try {
    const courses = await prisma.studyDocument.groupBy({
      by: ['courseCode', 'courseName'], _count: { _all: true }, orderBy: { courseCode: 'asc' }
    });
    return ok(res, courses);
  } catch (e) { next(e); }
});
router.get('/courses/:courseCode/weeks', async (req, res, next) => {
  try {
    const docs = await prisma.studyDocument.findMany({
      where: { courseCode: req.params.courseCode, status: 'COMPLETED' },
      select: { id: true, title: true, weekNumber: true, pageCount: true, chunkCount: true },
      orderBy: { weekNumber: 'asc' }
    });
    return ok(res, docs);
  } catch (e) { next(e); }
});
export default router;
