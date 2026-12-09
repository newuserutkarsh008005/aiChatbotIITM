import { fail } from '../utils/http.js';
export function notFound(req, res) {
  return fail(res, 404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`);
}
export function errorHandler(err, req, res, next) {
  console.error(err);
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  return fail(res, status, err.code || 'INTERNAL_ERROR',
    status === 500 ? 'An unexpected server error occurred' : err.message);
}
