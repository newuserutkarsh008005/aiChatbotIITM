import express from 'express';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import documentsRoutes from './modules/documents/documents.routes.js';
import knowledgeRoutes from './modules/knowledge/knowledge.routes.js';
import tutorRoutes from './modules/tutor/tutor.routes.js';
import pyqRoutes from './modules/pyq/pyq.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import { notFound, errorHandler } from './middleware/error-handler.js';
import { env } from './config/env.js';
import { prisma } from './config/database.js';
import { ok } from './utils/http.js';

const app = express();
// Vercel runs behind a trusted proxy; required for client IP rate limiting.
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN.split(',').map(s => s.trim()), credentials: false }));
app.use(express.json({ limit: '4mb' }));
// Generated tutor illustrations are served from local storage in development.
// Use durable object storage and signed URLs when deploying to ephemeral hosts.
app.use('/api/v1/visuals', express.static(path.resolve(env.GENERATED_IMAGE_DIR), {
  fallthrough: false,
  immutable: true,
  maxAge: '7d',
  setHeaders(res) { res.setHeader('X-Content-Type-Options', 'nosniff'); }
}));
app.use(rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }));

app.get('/api/v1/health', async (_req, res) => {
  let database = 'disconnected';
  try { await prisma.$queryRaw`SELECT 1`; database = 'connected'; } catch {}
  return ok(res, { status: 'ok', database, timestamp: new Date().toISOString() });
});
app.use('/api/v1/documents', documentsRoutes);
app.use('/api/v1/knowledge', knowledgeRoutes);
app.use('/api/v1/tutor', tutorRoutes);
app.use('/api/v1/pyq', pyqRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use(notFound);
app.use(errorHandler);
export default app;
