const ok = (res, data = null, message = 'Success') =>
  res.status(200).json({ success: true, message, data });
 
const created = (res, data = null, message = 'Created') =>
  res.status(201).json({ success: true, message, data });
 
const accepted = (res, data = null, message = 'Request queued') =>
  res.status(202).json({ success: true, message, data });
 
const badRequest = (res, message = 'Bad request', error = 'BAD_REQUEST') =>
  res.status(400).json({ success: false, message, error });
 
const notFound = (res, message = 'Not found') =>
  res.status(404).json({ success: false, message, error: 'NOT_FOUND' });
 
const conflict = (res, message = 'Conflict', error = 'CONFLICT') =>
  res.status(409).json({ success: false, message, error });
 
const tooMany = (res, message = 'Too many requests') =>
  res.status(429).json({ success: false, message, error: 'RATE_LIMITED' });
 
const serverError = (res, message = 'Internal server error') =>
  res.status(500).json({ success: false, message, error: 'INTERNAL_ERROR' });
 
module.exports = { ok, created, accepted, badRequest, notFound, conflict, tooMany, serverError };