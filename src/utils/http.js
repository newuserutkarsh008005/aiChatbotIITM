export const ok = (res, data, message = 'Request completed', status = 200) =>
  res.status(status).json({ success: true, message, data });

export const fail = (res, status, code, message, details) =>
  res.status(status).json({ success: false, error: { code, message, ...(details ? { details } : {}) } });
