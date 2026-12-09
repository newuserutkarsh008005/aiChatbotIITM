import { env } from '../config/env.js';
import { fail } from '../utils/http.js';

export function requireIngestionKey(req, res, next) {
  if (!env.INGESTION_API_KEY) {
    if (env.NODE_ENV === 'production') {
      return fail(res, 503, 'INGESTION_KEY_NOT_CONFIGURED', 'Document ingestion is disabled until an ingestion key is configured');
    }
    return next();
  }
  if (req.get('x-ingestion-key') !== env.INGESTION_API_KEY) {
    return fail(res, 401, 'INVALID_INGESTION_KEY', 'A valid x-ingestion-key is required');
  }
  next();
}
