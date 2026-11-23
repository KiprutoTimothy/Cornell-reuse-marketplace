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
    headers['X-User-Id'] = String(userId); // deprecated fallback for pages without a token
  }

  let body;
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (formData) {
    body = formData; // dont set content type
  }

  const res = await fetch(`/api${path}`, { method, headers, body });
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ApiError(res.status, e.code ?? 'UNKNOWN', e.message ?? 'Something went wrong', e.details ?? []);
  }
  return data;
}

export function errorSummary(err) {
  if (err instanceof ApiError && err.details.length) {
    return err.details.map((d) => d.message).join(' ');
  }
  if (err instanceof ApiError) {
    if (err.code === 'INVALID_CREDENTIALS') return err.message || 'Invalid email or password.';
    if (err.code === 'UNAUTHENTICATED' || err.status === 401) return err.message || 'Please log in to continue.';
    if (err.code === 'LISTING_NOT_FOUND') return 'That listing no longer exists.';
    if (err.message) return err.message;
    if (err.status === 403) return 'You do not have permission to do that.';
    if (err.status === 404) return 'The requested item was not found.';
  }
  return err.message || 'Something went wrong';
}