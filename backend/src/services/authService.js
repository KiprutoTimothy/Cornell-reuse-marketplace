// Registration, login, logout and session lookup (Backend 3).
const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { hashPassword, verifyPassword, DUMMY_HASH, newSessionToken, hashToken } = require('../utils/password');
const { validateRegister, validateLogin } = require('../validators/authValidator');

const SESSION_DAYS = 7;
const UNIQUE_FAILED = 'P2002';

// The only user fields ever sent to the client about the logged-in user.
const publicSelf = (user) => ({ id: user.id, email: user.email, name: user.name });

function throwIfInvalid(errors, message) {
  if (errors.length > 0) throw new AppError(400, 'VALIDATION_ERROR', message, errors);
}

async function createSession(userId) {
  const token = newSessionToken();
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return token;
}

async function register(body) {
  const { data, errors } = validateRegister(body);
  throwIfInvalid(errors, 'Invalid registration data.');

  const emailTaken = () => new AppError(409, 'EMAIL_TAKEN', 'An account with that email already exists.');
  if (await prisma.user.findUnique({ where: { email: data.email } })) throw emailTaken();

  let user;
  try {
    user = await prisma.user.create({
      data: { email: data.email, name: data.name, passwordHash: await hashPassword(data.password) },
    });
  } catch (err) {
    if (err?.code === UNIQUE_FAILED) throw emailTaken(); // registered concurrently
    throw err;
  }

  return { user: publicSelf(user), token: await createSession(user.id) };
}

async function login(body) {
  const { data, errors } = validateLogin(body);
  throwIfInvalid(errors, 'Invalid login data.');

  const user = await prisma.user.findUnique({ where: { email: data.email } });
  const ok = await verifyPassword(data.password, user?.passwordHash || (await DUMMY_HASH));
  if (!user || !user.passwordHash || !ok) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }

  return { user: publicSelf(user), token: await createSession(user.id) };
}

async function logout(token) {
  if (!token) return;
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

// Returns the user for a valid, unexpired token, or null.
async function userForToken(token) {
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt <= new Date()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  return session.user;
}

async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Your account could not be found. Please log in again.');
  return publicSelf(user);
}

// Public profile shown to other users. Never includes the email.
async function getPublicUser(id) {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  return user;
}

module.exports = { register, login, logout, userForToken, getMe, getPublicUser, SESSION_DAYS };
