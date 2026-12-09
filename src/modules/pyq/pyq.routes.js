import { Router } from 'express';
import { z } from 'zod';
import { fail, ok } from '../../utils/http.js';
import { requireIngestionKey } from '../../middleware/ingestion-key.js';
import { prisma } from '../../config/database.js';
import { createExplanation, getAnalytics, getMockTest, getQuestion, getTopics, listPyqDocuments, listQuestions, preparePyq, recordPractice, startMockTest, submitMockTest } from './pyq.service.js';

const router = Router();
const questionTypes = ['MCQ', 'MSQ', 'NAT', 'SUBJECTIVE', 'UNKNOWN'];
const filterSchema = z.object({
  courseCode: z.string().trim().min(1).max(50).optional(),
  documentId: z.string().trim().min(1).max(100).optional(),
  documentType: z.enum(['PYQ', 'QUIZ', 'END_TERM']).optional(),
  examType: z.string().trim().min(1).max(100).optional(),
  topic: z.string().trim().min(1).max(200).optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'UNKNOWN']).optional(),
  questionType: z.enum(questionTypes).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).optional()
});
const sessionIdSchema = z.string().trim().min(1).max(100);
const practiceSchema = z.object({
  sessionId: sessionIdSchema,
  questionId: z.string().min(1).optional(),
  answer: z.unknown().optional(),
  timeTakenSeconds: z.number().int().min(0).max(86400).optional(),
  courseCode: z.string().trim().min(1).max(50).optional(),
  documentId: z.string().trim().min(1).max(100).optional(),
  documentType: z.enum(['PYQ', 'QUIZ', 'END_TERM']).optional(),
  topic: z.string().trim().min(1).max(200).optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'UNKNOWN']).optional(),
  questionType: z.enum(questionTypes).optional(),
  limit: z.number().int().min(1).max(50).default(10)
}).refine(value => !value.questionId || Object.hasOwn(value, 'answer'), {
  message: 'answer is required when questionId is provided', path: ['answer']
});
const mockStartSchema = z.object({
  sessionId: sessionIdSchema,
  courseCode: z.string().trim().min(1).max(50),
  documentId: z.string().trim().min(1).max(100).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  topic: z.string().trim().min(1).max(200).optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'UNKNOWN']).optional(),
  documentType: z.enum(['PYQ', 'QUIZ', 'END_TERM']).optional(),
  questionCount: z.number().int().min(1).max(100).default(10),
  totalMarks: z.number().positive().max(10000).optional(),
  durationMinutes: z.number().int().min(1).max(600)
});
const mockSubmitSchema = z.object({
  sessionId: sessionIdSchema,
  answers: z.array(z.object({ questionId: z.string().min(1), answer: z.unknown() })).max(100)
});

function parseQuery(schema, req, res) {
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    fail(res, 400, 'VALIDATION_ERROR', 'Invalid query parameters', parsed.error.issues);
    return null;
  }
  return parsed.data;
}

router.get('/documents', async (req, res, next) => {
  const query = parseQuery(filterSchema.pick({ courseCode: true, examType: true }), req, res);
  if (!query) return;
  try { return ok(res, await listPyqDocuments(query)); } catch (error) { next(error); }
});

router.get('/questions', async (req, res, next) => {
  const query = parseQuery(filterSchema, req, res);
  if (!query) return;
  try { return ok(res, await listQuestions(query)); } catch (error) { next(error); }
});

router.get('/questions/:id', async (req, res, next) => {
  try {
    const question = await getQuestion(req.params.id);
    if (!question) return fail(res, 404, 'QUESTION_NOT_FOUND', 'Question not found');
    const explanation = await createExplanation(await prisma.question.findUnique({
      where: { id: question.id }, include: { document: { select: { courseCode: true, courseName: true } } }
    }));
    return ok(res, { ...question, explanation });
  } catch (error) { next(error); }
});

router.get('/topics', async (req, res, next) => {
  const query = parseQuery(filterSchema.pick({ courseCode: true, documentId: true, documentType: true }), req, res);
  if (!query) return;
  try { return ok(res, await getTopics(query)); } catch (error) { next(error); }
});

router.get('/analytics/:sessionId', async (req, res, next) => {
  const sessionId = sessionIdSchema.safeParse(req.params.sessionId);
  const filters = filterSchema.pick({ courseCode: true }).safeParse(req.query);
  if (!sessionId.success || !filters.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid analytics request');
  try { return ok(res, await getAnalytics(sessionId.data, filters.data)); } catch (error) { next(error); }
});

router.post('/prepare', async (req, res, next) => {
  const parsed = filterSchema.pick({ courseCode: true, documentId: true, documentType: true }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid preparation request', parsed.error.issues);
  try { return ok(res, await preparePyq(parsed.data), 'Preparation analysis generated'); } catch (error) { next(error); }
});

router.post('/practice', async (req, res, next) => {
  const parsed = practiceSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid practice request', parsed.error.issues);
  try {
    const input = parsed.data;
    if (input.questionId) {
      const question = await prisma.question.findUnique({
        where: { id: input.questionId },
        include: { document: { select: { id: true, title: true, courseCode: true, courseName: true, documentType: true, examType: true, examDate: true } } }
      });
      if (!question) return fail(res, 404, 'QUESTION_NOT_FOUND', 'Question not found');
      return ok(res, await recordPractice({
        sessionId: input.sessionId,
        question,
        answer: input.answer,
        timeTakenSeconds: input.timeTakenSeconds
      }), 'Practice answer recorded');
    }
    const { questions } = await listQuestions({ ...input, limit: input.limit, page: 1 });
    return ok(res, { questions }, 'Practice questions selected');
  } catch (error) { next(error); }
});

router.post('/mock/start', async (req, res, next) => {
  const parsed = mockStartSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid mock-test request', parsed.error.issues);
  try {
    const test = await startMockTest(parsed.data);
    if (!test) return fail(res, 404, 'QUESTIONS_NOT_FOUND', 'No matching questions are available');
    return ok(res, test, 'Mock test started', 201);
  } catch (error) { next(error); }
});

router.post('/mock/submit', async (req, res, next) => {
  const parsed = mockSubmitSchema.extend({ mockTestId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid mock-test submission', parsed.error.issues);
  try {
    const { mockTestId, ...input } = parsed.data;
    const result = await submitMockTest({ id: mockTestId, ...input });
    if (result.error === 'NOT_FOUND') return fail(res, 404, 'MOCK_TEST_NOT_FOUND', 'Mock test not found');
    return ok(res, result, result.alreadySubmitted ? 'Mock test was already completed' : 'Mock test submitted');
  } catch (error) { next(error); }
});

router.get('/mock/:id', async (req, res, next) => {
  const sessionId = sessionIdSchema.safeParse(req.query.sessionId);
  if (!sessionId.success) return fail(res, 400, 'VALIDATION_ERROR', 'sessionId query parameter is required');
  try {
    const test = await getMockTest(req.params.id);
    if (!test || test.sessionId !== sessionId.data) return fail(res, 404, 'MOCK_TEST_NOT_FOUND', 'Mock test not found');
    return ok(res, test);
  } catch (error) { next(error); }
});

router.post('/documents/:id/process', requireIngestionKey, async (req, res, next) => {
  try {
    const document = await prisma.studyDocument.findUnique({ where: { id: req.params.id } });
    if (!document || !['PYQ', 'QUIZ', 'END_TERM'].includes(document.documentType)) {
      return fail(res, 404, 'PYQ_DOCUMENT_NOT_FOUND', 'Question paper document not found');
    }
    const { processDocument } = await import('../../rag/rag.service.js');
    return ok(res, await processDocument(document.id), 'Question document processed');
  } catch (error) { next(error); }
});

export default router;
