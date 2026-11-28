/**
 * Handles requests to unknown routes.
 */
export function notFound(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Central Express error handler that formats common Mongoose and app errors.
 */
export function errorHandler(err, req, res, next) {
  // Invalid MongoDB ObjectId format
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid canvas ID format' });
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal server error',
  });
}
