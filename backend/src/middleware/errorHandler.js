// Central error handler. Never leaks internal reasons (matches the frontend's
// existing convention of one generic user-facing error message).
export function errorHandler(err, req, res, next) {
  console.error(err)
  if (res.headersSent) return next(err)
  const status = err.status || 500
  res.status(status).json({ error: err.publicMessage || 'A server error occurred. Please try again.' })
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' })
}
