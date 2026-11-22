const SESSION_KEY = 'reuse_auth_session';

export function getAuthSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearAuthSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function getCurrentUser() {
  return getAuthSession()?.user ?? null;
}

export function getAuthToken() {
  return getAuthSession()?.token ?? null;
}

// Preserved for Frontend 2 (OwnerActions) and api/client.js
export function getCurrentUserId() {
  return getCurrentUser()?.id ?? null;
}