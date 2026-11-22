import { getAuthToken, getCurrentUserId } from '../auth/currentUser';

export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details; // [{ field, message }]
  }
}

export async function apiFetch(path, { method = 'GET', json, formData } = {}) {
  const headers = {};
  const token = getAuthToken();
  const userId = getCurrentUserId();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (userId) {
    headers['X-User-Id'] = String(userId); // placeholder until Backend 3 replaces requireAuth.js
  }

  let body;
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (formData) {
    body = formData; // do NOT set Content-Type; the browser adds the boundary
  }

  // Note: if Backend 3 uses session cookies instead of Bearer tokens, add `credentials: 'include'` here.
  const res = await fetch(`/api${path}`, { method, headers, body });
  if (res.status === 204) return null; // delete responses have no body

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ApiError(res.status, e.code ?? 'UNKNOWN', e.message ?? 'Something went wrong', e.details ?? []);
  }
  return data;
}

// One readable string for banner-style errors
export function errorSummary(err) {
  if (err instanceof ApiError && err.details.length) {
    return err.details.map((d) => d.message).join(' ');
  }
  if (err instanceof ApiError && err.status === 401) return 'Please log in to continue.';
  if (err instanceof ApiError && err.status === 403) return 'You can only change your own listings.';
  if (err instanceof ApiError && err.status === 404) return 'That listing no longer exists.';
  return err.message || 'Something went wrong';
}