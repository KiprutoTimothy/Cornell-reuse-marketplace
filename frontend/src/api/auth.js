import { ApiError, apiFetch } from './client';

// Flip to false once Backend 3 implements /api/auth/* endpoints
const USE_MOCK_AUTH = true;
const MOCK_USERS_KEY = 'reuse_mock_users';

// Matches backend/prisma/seed.js so X-User-Id works with Backend 2's SQLite DB
const SEEDED_USERS = [
  { id: 1, email: 'alice@cornell.edu', name: 'Alice Student' },
  { id: 2, email: 'bob@cornell.edu', name: 'Bob Student' },
];

function loadMockUsers() {
  try {
    const raw = localStorage.getItem(MOCK_USERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(SEEDED_USERS));
  return SEEDED_USERS;
}

export function isCornellEmail(email) {
  return /^[^@\s]+@cornell\.edu$/i.test(email.trim());
}

export async function login({ email, password }) {
  const normalized = email.trim().toLowerCase();

  if (!USE_MOCK_AUTH) {
    return apiFetch('/auth/login', { method: 'POST', json: { email: normalized, password } });
  }

  const users = loadMockUsers();
  const found = users.find((u) => u.email.toLowerCase() === normalized);
  if (!found) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'No account found for that Cornell email. Try alice@cornell.edu or register.');
  }

  // Keep token: null in mock mode so api/client.js sends X-User-Id to Backend 2
  return { user: { id: found.id, email: found.email, name: found.name }, token: null };
}

export async function register({ name, email, password }) {
  const normalized = email.trim().toLowerCase();

  if (!USE_MOCK_AUTH) {
    return apiFetch('/auth/register', { method: 'POST', json: { name: name.trim(), email: normalized, password } });
  }

  if (!isCornellEmail(normalized)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid email.', [
      { field: 'email', message: 'Please use a valid @cornell.edu email address.' },
    ]);
  }

  const users = loadMockUsers();
  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with that email already exists.');
  }

  const nextId = Math.max(0, ...users.map((u) => u.id)) + 1;
  const created = { id: nextId, email: normalized, name: name.trim() };
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify([...users, created]));

  return { user: created, token: null };
}

export async function logoutRequest() {
  if (!USE_MOCK_AUTH) {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => null);
  }
}