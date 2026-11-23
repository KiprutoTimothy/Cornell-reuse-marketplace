// Authentication middleware (Backend 3).
//
// The client logs in with POST /api/auth/login and sends the returned token as
//   Authorization: Bearer <token>
//
// Interface other code relies on:
//   - On success: sets req.user = { id: <Int User.id> } and req.authToken, then calls next().
//   - Not logged in: next(new AppError(401, 'UNAUTHENTICATED', ...)).
//
// DEPRECATED dev fallback: outside NODE_ENV=production, a request with no
// Authorization header may still send "X-User-Id: <number>" to act as that
// user, so frontend code written before login existed keeps working. Remove
// this once every frontend page sends the Bearer token.
const AppError = require('../utils/AppError');
const { userForToken } = require('../services/authService');

const unauthenticated = (message = 'You must be logged in.') => new AppError(401, 'UNAUTHENTICATED', message);

function bearerToken(req) {
  const header = req.get('Authorization');
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match ? match[1] : '';
}

function devUserId(req) {
  if (process.env.NODE_ENV === 'production') return null;
  const raw = req.get('X-User-Id');
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function requireAuth(req, res, next) {
  const token = bearerToken(req);

  if (token === null) {
    const id = devUserId(req);
    if (!id) return next(unauthenticated());
    req.user = { id };
    return next();
  }

  const user = token ? await userForToken(token) : null;
  if (!user) return next(unauthenticated('Your session has expired. Please log in again.'));

  req.user = { id: user.id };
  req.authToken = token;
  return next();
}

module.exports = requireAuth;
module.exports.bearerToken = bearerToken;
