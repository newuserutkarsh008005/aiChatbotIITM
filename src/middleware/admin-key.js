import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { fail } from '../utils/http.js';

export function isValidAdminKey(candidate, configuredKey = env.INGESTION_API_KEY) {
  if (typeof candidate !== 'string' || typeof configuredKey !== 'string' || !configuredKey) return false;
  const candidateBuffer = Buffer.from(candidate);
  const configuredBuffer = Buffer.from(configuredKey);
  return candidateBuffer.length === configuredBuffer.length
    && crypto.timingSafeEqual(candidateBuffer, configuredBuffer);
}

export function requireAdminKey(req, res, next) {
  if (!env.INGESTION_API_KEY) {
    return fail(res, 503, 'ADMIN_KEY_NOT_CONFIGURED', 'Admin content management is disabled until INGESTION_API_KEY is configured');
  }
  if (!isValidAdminKey(req.get('x-ingestion-key'))) {
    return fail(res, 401, 'INVALID_ADMIN_KEY', 'A valid admin ingestion key is required');
  }
  req.adminPrincipal = 'shared-ingestion-key';
  return next();
}