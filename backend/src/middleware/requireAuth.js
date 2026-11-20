// TEMPORARY PLACEHOLDER: Backend 3 replaces this file with real authentication.
//
// The interface other code relies on (and which the real version must keep):
//   - On success: sets req.user = { id: <Int User.id> } and calls next().
//   - Not logged in: responds 401 { error: { code: "UNAUTHENTICATED", ... } }.
//
// Until then, for local development and tests only, the caller says who they
// are with an "X-User-Id: <number>" header. This is NOT secure, and it is
// disabled when NODE_ENV=production.
const AppError = require('../utils/AppError');

function requireAuth(req, res, next) {
  const raw = req.get('X-User-Id');

  if (process.env.NODE_ENV === 'production' || !raw || !/^\d+$/.test(raw)) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'You must be logged in.'));
  }

  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'You must be logged in.'));
  }

  req.user = { id };
  return next();
}

module.exports = requireAuth;
