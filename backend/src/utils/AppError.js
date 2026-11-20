// An expected, client-facing error. The error handler turns it into:
//   { "error": { "code", "message", "details"? } }
// with the given HTTP status. Anything that is not an AppError becomes a 500.
class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = AppError;
